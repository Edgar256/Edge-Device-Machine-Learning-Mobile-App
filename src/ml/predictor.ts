import type {PatientPayload, PredictResponse} from '../api';
import {buildFeatureVector} from './featureBuilder';
import {modelManager} from './modelManager';

export async function predictOnDevice(
  body: PatientPayload,
): Promise<PredictResponse> {
  await modelManager.initialize();

  const spec = modelManager.getFeatureSpec();
  const vector = buildFeatureVector(body, spec);
  const proba_malaria = await modelManager.runInference(vector);
  const isMalaria = proba_malaria >= spec.decision_threshold;

  return {
    label: isMalaria ? spec.positive_label : spec.negative_label,
    confidence: isMalaria ? proba_malaria : 1 - proba_malaria,
    proba_malaria,
    model_version: modelManager.getActiveModelVersion(),
  };
}
