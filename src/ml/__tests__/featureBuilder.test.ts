import type {PatientPayload} from '../../api';
import {bundledFeatureSpec} from '../bundledModel';
import {
  buildFeatureVector,
  buildPipelineRow,
  canonicalizeFacility,
  canonicalizeZone,
} from '../featureBuilder';

describe('featureBuilder', () => {
  const samplePayload: PatientPayload = {
    patient_id: 'P001',
    health_facility_name: 'Kasomoro HC',
    date_of_visit: '2026-02-15',
    age: 12,
    gender: 'Female',
    geographical_zone: 'Mbaraara',
    fever: 'Yes',
    headache: 'Yes',
    chills: 'Yes',
    vomiting: 'No',
    fatigue: 'Yes',
    other_symptoms: 'cough flue',
    fever_duration_days: 3,
    anemia_signs: 'No',
    season_of_visit: 'Rainy',
    recent_travel: 'No',
    exposure_risk: 'Yes',
    household_malaria_history: 'No',
  };

  it('canonicalizes facility and zone names', () => {
    expect(canonicalizeFacility('Kasomoro HC')).toBe('kasomoro_health_centre');
    expect(canonicalizeZone('Mbaraara')).toBe('mbaraara');
  });

  it('builds a 71-dimensional feature vector', () => {
    const vector = buildFeatureVector(samplePayload, bundledFeatureSpec);
    expect(vector).toHaveLength(71);
    expect(vector[0]).toBe(12);
  });

  it('one-hot encodes fever yes', () => {
    const row = buildPipelineRow(samplePayload, bundledFeatureSpec);
    expect(row['Fever (Yes/No)']).toBe('yes');

    const vector = buildFeatureVector(samplePayload, bundledFeatureSpec);
    const feverYesIndex = bundledFeatureSpec.feature_names.indexOf(
      'Fever (Yes/No)_yes',
    );
    const feverNoIndex = bundledFeatureSpec.feature_names.indexOf(
      'Fever (Yes/No)_no',
    );
    expect(vector[feverYesIndex]).toBe(1);
    expect(vector[feverNoIndex]).toBe(0);
  });

  it('derives visit_month from date_of_visit', () => {
    const row = buildPipelineRow(samplePayload, bundledFeatureSpec);
    expect(row.visit_month).toBe('february');
  });

  it('applies defaults for blank facility and zone', () => {
    const payload: PatientPayload = {
      ...samplePayload,
      health_facility_name: '',
      geographical_zone: '',
    };
    const row = buildPipelineRow(payload, bundledFeatureSpec);
    expect(row['Health Facility Name']).toBe('kasomoro_health_centre');
    expect(row['Geographical Zone']).toBe('mbaraara');
  });
});
