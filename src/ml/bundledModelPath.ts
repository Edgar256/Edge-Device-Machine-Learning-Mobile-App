import {Image, Platform} from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import {bundledModelAsset, BUNDLED_MODEL_VERSION} from './bundledModel';

const ANDROID_BUNDLE_ASSET_PATH = 'models/v1.0.0/model.tflite';

function buildBundledModelSources(resolvedUri: string): string[] {
  const sources: string[] = [];

  if (Platform.OS === 'android') {
    sources.push(ReactNativeBlobUtil.fs.asset(ANDROID_BUNDLE_ASSET_PATH));
  }

  if (resolvedUri.startsWith('file://') || resolvedUri.startsWith('http')) {
    sources.push(resolvedUri);
  } else if (Platform.OS === 'ios') {
    sources.push(resolvedUri.startsWith('/') ? `file://${resolvedUri}` : resolvedUri);
  }

  return sources;
}

async function copyModelSource(src: string, destPath: string): Promise<void> {
  await ReactNativeBlobUtil.fs.cp(src, destPath);
}

/**
 * Copies the bundled .tflite model into app storage and returns a file path.
 * Required on Android release builds where Metro embeds the model as a raw
 * resource name (no URL protocol), which react-native-fast-tflite cannot load.
 */
export async function ensureBundledModelFilePath(): Promise<string> {
  const dir = `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/models/bundled/v${BUNDLED_MODEL_VERSION}`;
  const destPath = `${dir}/model.tflite`;

  if (await ReactNativeBlobUtil.fs.exists(destPath)) {
    return destPath;
  }

  await ReactNativeBlobUtil.fs.mkdir(dir);

  const resolved = Image.resolveAssetSource(bundledModelAsset);
  if (!resolved?.uri) {
    throw new Error('Could not resolve bundled TFLite model asset');
  }

  const sources = buildBundledModelSources(resolved.uri);
  let lastError: unknown;

  for (const src of sources) {
    try {
      await copyModelSource(src, destPath);
      if (await ReactNativeBlobUtil.fs.exists(destPath)) {
        return destPath;
      }
    } catch (error) {
      lastError = error;
      await ReactNativeBlobUtil.fs.unlink(destPath).catch(() => undefined);
    }
  }

  const detail =
    lastError instanceof Error ? lastError.message : String(lastError ?? 'unknown');
  throw new Error(
    `Failed to load bundled TFLite model (${detail}). Rebuild the app after running npm run sync-models.`,
  );
}
