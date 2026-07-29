import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactNativeBlobUtil from 'react-native-blob-util';
import {loadTensorflowModel, TfliteModel} from 'react-native-fast-tflite';
import semver from 'semver';
import {
  bundledFeatureSpec,
  bundledManifest,
  BUNDLED_MODEL_VERSION,
} from './bundledModel';
import {ensureBundledModelFilePath} from './bundledModelPath';
import type {FeatureSpec, ModelManifest, ModelRelease} from './types';

const APP_VERSION = '1.0.0';
const GITHUB_RAW_BASE =
  'https://raw.githubusercontent.com/Edgar256/Optimised-Edge-Device-Machine-Learning-Model-For-Malaria-Diagnosis/dev';
const MANIFEST_URL = `${GITHUB_RAW_BASE}/models/tflite/manifest.json`;
const ACTIVE_VERSION_KEY = '@malaria/active_model_version';
const LAST_CHECK_KEY = '@malaria/last_manifest_check';
const MANIFEST_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

type ModelSource =
  | {kind: 'bundled'; version: string}
  | {kind: 'file'; version: string; modelPath: string};

export type ModelUpdateInfo = {
  installedVersion: string;
  latestVersion: string | null;
  updateAvailable: boolean;
  releaseDate: string | null;
  sizeBytes: number | null;
  releaseNotes: string | null;
};

export type ModelSyncResult = {
  updated: boolean;
  version: string;
  message: string;
};

class ModelManager {
  private model: TfliteModel | null = null;
  private featureSpec: FeatureSpec = bundledFeatureSpec;
  private activeVersion: string = BUNDLED_MODEL_VERSION;
  private source: ModelSource = {kind: 'bundled', version: BUNDLED_MODEL_VERSION};
  private initPromise: Promise<void> | null = null;

  async initialize(): Promise<void> {
    if (!this.initPromise) {
      this.initPromise = this.doInitialize();
    }
    return this.initPromise;
  }

  private async doInitialize(): Promise<void> {
    const storedVersion = await AsyncStorage.getItem(ACTIVE_VERSION_KEY);
    if (storedVersion && (await this.versionDirExists(storedVersion))) {
      await this.loadVersionFromDisk(storedVersion);
    } else {
      await this.loadBundledModel();
    }
    void this.checkForUpdates();
  }

  getActiveModelVersion(): string {
    return this.activeVersion;
  }

  getFeatureSpec(): FeatureSpec {
    return this.featureSpec;
  }

  async runInference(vector: Float32Array): Promise<number> {
    if (!this.model) {
      await this.initialize();
    }
    if (!this.model) {
      throw new Error('TFLite model is not loaded');
    }

    const inputBuffer = new Float32Array(vector).buffer;
    const outputs = await this.model.run([inputBuffer]);
    const output = new Float32Array(outputs[0]);
    return output[0];
  }

  async fetchRemoteManifest(): Promise<ModelManifest | null> {
    try {
      const response = await fetch(MANIFEST_URL);
      if (!response.ok) {
        return null;
      }
      return (await response.json()) as ModelManifest;
    } catch {
      return null;
    }
  }

  async getModelUpdateInfo(): Promise<ModelUpdateInfo> {
    await this.initialize();
    const manifest = await this.fetchRemoteManifest();
    const installedVersion = this.activeVersion;
    const sizeBytes = await this.getInstalledModelSizeBytes();

    if (!manifest || !semver.valid(manifest.latest_version)) {
      return {
        installedVersion,
        latestVersion: null,
        updateAvailable: false,
        releaseDate: null,
        sizeBytes,
        releaseNotes: null,
      };
    }

    const latest = manifest.latest_version;
    const release = manifest.releases[latest];
    const updateAvailable = Boolean(
      release &&
        semver.valid(installedVersion) &&
        semver.valid(latest) &&
        semver.gt(latest, installedVersion) &&
        semver.gte(APP_VERSION, release.min_app_version),
    );

    return {
      installedVersion,
      latestVersion: latest,
      updateAvailable,
      releaseDate: release?.created_at_utc ?? manifest.updated_at_utc ?? null,
      sizeBytes,
      releaseNotes: release?.release_notes ?? null,
    };
  }

  async getInstalledModelSizeBytes(): Promise<number | null> {
    try {
      if (this.source.kind === 'file') {
        const exists = await ReactNativeBlobUtil.fs.exists(this.source.modelPath);
        if (exists) {
          const stat = await ReactNativeBlobUtil.fs.stat(this.source.modelPath);
          return stat.size ?? null;
        }
      }
      const bundledPath = await ensureBundledModelFilePath();
      const exists = await ReactNativeBlobUtil.fs.exists(bundledPath);
      if (!exists) {
        return null;
      }
      const stat = await ReactNativeBlobUtil.fs.stat(bundledPath);
      return stat.size ?? null;
    } catch {
      return null;
    }
  }

  async syncLatestModel(): Promise<ModelSyncResult> {
    await this.initialize();

    const manifest = await this.fetchRemoteManifest();
    if (!manifest) {
      throw new Error('Could not reach the model server. Check your internet connection.');
    }

    await AsyncStorage.setItem(LAST_CHECK_KEY, String(Date.now()));

    const latest = manifest.latest_version;
    if (!semver.valid(latest)) {
      throw new Error('Remote manifest has an invalid version.');
    }

    const release = manifest.releases[latest];
    if (!release) {
      throw new Error(`No release found for version ${latest}.`);
    }

    if (!semver.gte(APP_VERSION, release.min_app_version)) {
      throw new Error(
        `Model v${latest} requires app v${release.min_app_version} or newer.`,
      );
    }

    if (semver.lte(latest, this.activeVersion)) {
      return {
        updated: false,
        version: this.activeVersion,
        message: `Already on the latest model (v${this.activeVersion}).`,
      };
    }

    await this.downloadAndActivate(latest, release);
    return {
      updated: true,
      version: latest,
      message: `Model updated to v${latest}.`,
    };
  }

  async checkForUpdates(force = false): Promise<void> {
    try {
      const lastCheck = await AsyncStorage.getItem(LAST_CHECK_KEY);
      if (!force && lastCheck) {
        const elapsed = Date.now() - Number(lastCheck);
        if (elapsed < MANIFEST_CHECK_INTERVAL_MS) {
          return;
        }
      }

      const manifest = await this.fetchRemoteManifest();
      if (!manifest) {
        return;
      }

      await AsyncStorage.setItem(LAST_CHECK_KEY, String(Date.now()));

      const latest = manifest.latest_version;
      if (!semver.valid(latest)) {
        return;
      }

      const release = manifest.releases[latest];
      if (!release) {
        return;
      }

      if (!semver.gte(APP_VERSION, release.min_app_version)) {
        return;
      }

      if (semver.lte(latest, this.activeVersion)) {
        return;
      }

      await this.downloadAndActivate(latest, release);
    } catch {
      // Offline-first: keep current model on any update failure.
    }
  }

  private async loadBundledModel(): Promise<void> {
    const modelPath = await ensureBundledModelFilePath();
    this.model = await loadTensorflowModel({url: `file://${modelPath}`}, []);
    this.featureSpec = bundledFeatureSpec;
    this.activeVersion = BUNDLED_MODEL_VERSION;
    this.source = {kind: 'bundled', version: BUNDLED_MODEL_VERSION};
    await AsyncStorage.setItem(ACTIVE_VERSION_KEY, BUNDLED_MODEL_VERSION);
  }

  private async loadVersionFromDisk(version: string): Promise<void> {
    const dir = this.versionDir(version);
    const modelPath = `${dir}/model.tflite`;
    const specPath = `${dir}/feature_spec.json`;

    const modelExists = await ReactNativeBlobUtil.fs.exists(modelPath);
    const specExists = await ReactNativeBlobUtil.fs.exists(specPath);
    if (!modelExists || !specExists) {
      await this.loadBundledModel();
      return;
    }

    const specText = await ReactNativeBlobUtil.fs.readFile(specPath, 'utf8');
    const spec = JSON.parse(specText) as FeatureSpec;
    const model = await loadTensorflowModel({url: `file://${modelPath}`}, []);

    this.model = model;
    this.featureSpec = spec;
    this.activeVersion = version;
    this.source = {kind: 'file', version, modelPath};
  }

  private async downloadAndActivate(
    version: string,
    release: ModelRelease,
  ): Promise<void> {
    await ReactNativeBlobUtil.fs.mkdir(this.modelsRoot());
    const dir = this.versionDir(version);
    await ReactNativeBlobUtil.fs.mkdir(dir);

    const modelUrl = `${GITHUB_RAW_BASE}/${release.model_path}`;
    const specUrl = `${GITHUB_RAW_BASE}/${release.feature_spec_path}`;
    const modelPath = `${dir}/model.tflite`;
    const specPath = `${dir}/feature_spec.json`;

    const modelRes = await ReactNativeBlobUtil.config({fileCache: true}).fetch(
      'GET',
      modelUrl,
    );
    await ReactNativeBlobUtil.fs.mv(modelRes.path(), modelPath);

    const specRes = await ReactNativeBlobUtil.config({fileCache: true}).fetch(
      'GET',
      specUrl,
    );
    await ReactNativeBlobUtil.fs.mv(specRes.path(), specPath);

    const modelHash = await ReactNativeBlobUtil.fs.hash(modelPath, 'sha256');
    const specHash = await ReactNativeBlobUtil.fs.hash(specPath, 'sha256');

    if (
      modelHash.toLowerCase() !== release.model_sha256.toLowerCase() ||
      specHash.toLowerCase() !== release.feature_spec_sha256.toLowerCase()
    ) {
      await ReactNativeBlobUtil.fs.unlink(modelPath).catch(() => undefined);
      await ReactNativeBlobUtil.fs.unlink(specPath).catch(() => undefined);
      throw new Error('Downloaded model failed SHA-256 verification');
    }

    await this.loadVersionFromDisk(version);
    await AsyncStorage.setItem(ACTIVE_VERSION_KEY, version);
  }

  private modelsRoot(): string {
    return `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/models`;
  }

  private versionDir(version: string): string {
    return `${this.modelsRoot()}/v${version}`;
  }

  private async versionDirExists(version: string): Promise<boolean> {
    return ReactNativeBlobUtil.fs.exists(this.versionDir(version));
  }
}

export const modelManager = new ModelManager();

export {APP_VERSION, MANIFEST_URL, bundledManifest};
