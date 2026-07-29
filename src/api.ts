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
  model_version?: string;
};

export {predictOnDevice} from './ml/predictor';
