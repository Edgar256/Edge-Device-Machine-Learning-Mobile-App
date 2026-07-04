import AsyncStorage from '@react-native-async-storage/async-storage';
import ReactNativeBlobUtil from 'react-native-blob-util';
import {loadTensorflowModel, TfliteModel} from 'react-native-fast-tflite';
import semver from 'semver';
import {
  bundledFeatureSpec,
  bundledManifest,
  bundledModelAsset,
  BUNDLED_MODEL_VERSION,
} from './bundledModel';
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

  async checkForUpdates(force = false): Promise<void> {
    try {
      const lastCheck = await AsyncStorage.getItem(LAST_CHECK_KEY);
      if (!force && lastCheck) {
        const elapsed = Date.now() - Number(lastCheck);
        if (elapsed < MANIFEST_CHECK_INTERVAL_MS) {
          return;
        }
      }

      const response = await fetch(MANIFEST_URL);
      if (!response.ok) {
        return;
      }

      const manifest = (await response.json()) as ModelManifest;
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
    this.model = await loadTensorflowModel(bundledModelAsset, []);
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
