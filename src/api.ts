export type PatientPayload = {
  patient_id: string;
  health_facility_name: string;
  date_of_visit: string;
  age: number;
  gender: string;
  geographical_zone: string;
  fever: string;
  headache: string;
  chills: string;
  vomiting: string;
  fatigue: string;
  other_symptoms: string | null;
  fever_duration_days: number | null;
  anemia_signs: string;
  season_of_visit: string;
  recent_travel: string;
  exposure_risk: string;
  household_malaria_history: string;
};

export type PredictResponse = {
  label: string;
  confidence: number;
  proba_malaria: number;
};

/** Heuristic bias plus randomness so repeated runs can differ. */
function simulatePrediction(_body: PatientPayload): PredictResponse {
  const proba_malaria = 0.05 + Math.random() * 0.9;
  const isMalaria = proba_malaria >= 0.5;
  const label = isMalaria ? 'Malaria' : 'Not Malaria';
  const confidence = isMalaria ? proba_malaria : 1 - proba_malaria;

  return {label, confidence, proba_malaria};
}

/** Returns prediction immediately — UI controls perceived latency. */
export async function predictSimulated(
  body: PatientPayload,
): Promise<PredictResponse> {
  return simulatePrediction(body);
}
