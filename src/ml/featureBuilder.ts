import type {PatientPayload} from '../api';
import type {FeatureSpec} from './types';

const MONTH_NAMES = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

const YES_NO_COLUMNS = [
  'Fever (Yes/No)',
  'Headache (Yes/No)',
  'Chills (Yes/No)',
  'Vomiting (Yes/No)',
  'Fatigue (Yes/No)',
  'Anemia Signs (Yes/No)',
  'Recent Travel (Yes/No)',
  'Exposure Risk (e.g., mosquito-prone area) (Yes/No)',
  'Household Malaria History (Yes/No)',
];

function isBlank(value: string | null | undefined): boolean {
  return value == null || String(value).trim() === '';
}

function normalizeYesNo(value: string): string {
  return value.trim().toLowerCase();
}

export function canonicalizeFacility(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (normalized === '' || normalized === 'nan') {
    return '';
  }
  if (normalized.includes('test')) {
    return 'test_facility';
  }
  if (normalized.includes('kasomoro')) {
    return 'kasomoro_health_centre';
  }
  if (
    normalized.includes('mbaraara') ||
    normalized.includes('mbaraar') ||
    normalized.includes('mnaraara')
  ) {
    return 'mbaraara';
  }
  if (normalized.includes('kibaire') || normalized.includes('kib aire')) {
    return 'kibaire';
  }
  return normalized;
}

export function canonicalizeZone(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (normalized === '' || normalized === 'nan') {
    return '';
  }
  if (
    normalized.includes('mbaraara') ||
    normalized.includes('mbaraar') ||
    normalized.includes('mnaraara')
  ) {
    return 'mbaraara';
  }
  if (normalized.includes('kibaire') || normalized.includes('kib aire')) {
    return 'kibaire';
  }
  return normalized;
}

function parseVisitMonth(dateOfVisit: string): string {
  const raw = dateOfVisit.trim();
  const parsed = raw ? new Date(raw) : new Date();
  if (Number.isNaN(parsed.getTime())) {
    return MONTH_NAMES[new Date().getMonth()];
  }
  return MONTH_NAMES[parsed.getMonth()];
}

function sanitizeAge(age: number): number | null {
  if (age < 0 || age > 120) {
    return null;
  }
  return age;
}

function sanitizeFeverDuration(days: number | null): number | null {
  if (days == null || days < 0 || days > 60) {
    return null;
  }
  return days;
}

/** Map PatientPayload to preprocessing pipeline column names. */
export function buildPipelineRow(
  payload: PatientPayload,
  spec: FeatureSpec,
): Record<string, string | number> {
  const defaults = spec.defaults;

  const row: Record<string, string | number> = {
    Age: sanitizeAge(payload.age) ?? spec.numeric_imputer_statistics[0],
    'Gender (Male/Female)': normalizeYesNo(payload.gender),
    'Health Facility Name': isBlank(payload.health_facility_name)
      ? defaults.health_facility_name
      : canonicalizeFacility(payload.health_facility_name),
    'Geographical Zone': isBlank(payload.geographical_zone)
      ? defaults.geographical_zone
      : canonicalizeZone(payload.geographical_zone),
    'Season of Visit (Dry/Rainy)': isBlank(payload.season_of_visit)
      ? defaults.season
      : payload.season_of_visit.trim(),
    'Fever Duration (Days)':
      sanitizeFeverDuration(payload.fever_duration_days) ??
      spec.numeric_imputer_statistics[1],
    'Other Symptoms (Specify)': isBlank(payload.other_symptoms)
      ? spec.categorical_imputer_statistics[13]
      : payload.other_symptoms!.trim().toLowerCase(),
    visit_month: parseVisitMonth(payload.date_of_visit),
  };

  const yesNoMap: Record<string, string> = {
    'Fever (Yes/No)': payload.fever,
    'Headache (Yes/No)': payload.headache,
    'Chills (Yes/No)': payload.chills,
    'Vomiting (Yes/No)': payload.vomiting,
    'Fatigue (Yes/No)': payload.fatigue,
    'Anemia Signs (Yes/No)': payload.anemia_signs,
    'Recent Travel (Yes/No)': payload.recent_travel,
    'Exposure Risk (e.g., mosquito-prone area) (Yes/No)': payload.exposure_risk,
    'Household Malaria History (Yes/No)': payload.household_malaria_history,
  };

  for (const column of YES_NO_COLUMNS) {
    row[column] = normalizeYesNo(yesNoMap[column] ?? 'no');
  }

  // Impute categoricals when still blank after normalization.
  spec.categorical_columns.forEach((column, index) => {
    const value = row[column];
    if (value === '' || value == null) {
      row[column] = spec.categorical_imputer_statistics[index];
    }
  });

  return row;
}

/** Build the float32 feature vector expected by TFLite (length n_features). */
export function buildFeatureVector(
  payload: PatientPayload,
  spec: FeatureSpec,
): Float32Array {
  const row = buildPipelineRow(payload, spec);
  const vector = new Float32Array(spec.n_features);

  for (let i = 0; i < spec.feature_names.length; i++) {
    const featureName = spec.feature_names[i];

    if (spec.numeric_columns.includes(featureName)) {
      vector[i] = Number(row[featureName]);
      continue;
    }

    for (const column of spec.categorical_columns) {
      const prefix = `${column}_`;
      if (featureName.startsWith(prefix)) {
        const category = featureName.slice(prefix.length);
        vector[i] = String(row[column]) === category ? 1 : 0;
        break;
      }
    }
  }

  return vector;
}
