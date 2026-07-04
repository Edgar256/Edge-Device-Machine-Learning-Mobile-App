import bundledFeatureSpecJson from '../../assets/models/v1.0.0/feature_spec.json';
import bundledManifestJson from '../../assets/models/manifest.json';
import type {FeatureSpec, ModelManifest} from './types';

export const BUNDLED_MODEL_VERSION = '1.0.0';

export const bundledModelAsset = require('../../assets/models/v1.0.0/model.tflite');

export const bundledFeatureSpec = bundledFeatureSpecJson as FeatureSpec;
export const bundledManifest = bundledManifestJson as ModelManifest;
