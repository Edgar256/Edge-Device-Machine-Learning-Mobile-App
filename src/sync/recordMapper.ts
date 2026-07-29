import type {PendingRecord} from './pendingRecords';

function toYesNo(value: string): 'yes' | 'no' | '' {
  const normalized = value.trim().toLowerCase();
  if (normalized === 'yes') {
    return 'yes';
  }
  if (normalized === 'no') {
    return 'no';
  }
  return '';
}

function toGender(value: string): string {
  return value.trim().toLowerCase();
}

function normalizeDate(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return trimmed;
  }
  const match = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (match) {
    return `${match[3]}-${match[2]}-${match[1]}`;
  }
  return trimmed;
}

export type PatientCreateBody = {
  patient_id_anonymous_code: string;
  health_facility_name: string;
  date_of_visit: string | null;
  age: number;
  gender: string;
  geographical_zone: string;
  fever: 'yes' | 'no' | '';
  headache: 'yes' | 'no' | '';
  chills: 'yes' | 'no' | '';
  vomiting: 'yes' | 'no' | '';
  fatigue: 'yes' | 'no' | '';
  other_symptoms_specify: string | null;
  fever_duration_days: number | null;
  anemia_signs: 'yes' | 'no' | '';
  season_of_visit: 'Dry' | 'Rainy' | '';
  recent_travel: 'yes' | 'no' | '';
  exposure_risk: 'yes' | 'no' | '';
  household_malaria_history: 'yes' | 'no' | '';
  rdt_result: '' | 'positive' | 'negative';
  microscopy_result: '' | 'positive' | 'negative';
  final_confirmed_diagnosis: 'Malaria' | 'Not malaria' | '';
  treatment_given: string | null;
  latitude?: number;
  longitude?: number;
};

export function mapRecordToPatientCreate(
  record: PendingRecord,
): PatientCreateBody {
  const {body, result} = record;
  const diagnosis: 'Malaria' | 'Not malaria' | '' =
    result.label === 'Malaria'
      ? 'Malaria'
      : result.label === 'Not malaria'
        ? 'Not malaria'
        : '';

  const payload: PatientCreateBody = {
    patient_id_anonymous_code: body.patient_id,
    health_facility_name: body.health_facility_name,
    date_of_visit: normalizeDate(body.date_of_visit),
    age: body.age,
    gender: toGender(body.gender),
    geographical_zone: body.geographical_zone,
    fever: toYesNo(body.fever),
    headache: toYesNo(body.headache),
    chills: toYesNo(body.chills),
    vomiting: toYesNo(body.vomiting),
    fatigue: toYesNo(body.fatigue),
    other_symptoms_specify: body.other_symptoms,
    fever_duration_days: body.fever_duration_days,
    anemia_signs: toYesNo(body.anemia_signs),
    season_of_visit:
      body.season_of_visit === 'Dry' || body.season_of_visit === 'Rainy'
        ? body.season_of_visit
        : '',
    recent_travel: toYesNo(body.recent_travel),
    exposure_risk: toYesNo(body.exposure_risk),
    household_malaria_history: toYesNo(body.household_malaria_history),
    rdt_result: '',
    microscopy_result: '',
    final_confirmed_diagnosis: diagnosis,
    treatment_given: null,
  };

  if (record.latitude != null && record.longitude != null) {
    payload.latitude = record.latitude;
    payload.longitude = record.longitude;
  }

  return payload;
}
