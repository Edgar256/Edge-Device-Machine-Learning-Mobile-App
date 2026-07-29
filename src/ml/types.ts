export type FeatureSpec = {
  schema_version: number;
  model_name: string;
  n_features: number;
  feature_names: string[];
  numeric_columns: string[];
  categorical_columns: string[];
  numeric_imputer_statistics: number[];
  categorical_imputer_statistics: string[];
  one_hot_categories: Record<string, string[]>;
  handle_unknown: string;
  api_field_map: Record<string, string>;
  yes_no_encoding: Record<string, string>;
  defaults: {
    health_facility_name: string;
    geographical_zone: string;
    season: string;
  };
  risk_thresholds: {
    high_confidence: number;
    medium_confidence: number;
    fever_temperature_celsius: number;
  };
  decision_threshold: number;
  positive_label: string;
  negative_label: string;
  output: {
    name: string;
    dtype: string;
    shape: number[];
  };
};

export type ModelRelease = {
  model_path: string;
  feature_spec_path: string;
  metadata_path: string;
  model_sha256: string;
  feature_spec_sha256: string;
  min_app_version: string;
  release_notes: string;
  created_at_utc: string;
};

export type ModelManifest = {
  schema_version: number;
  latest_version: string;
  model_name: string;
  updated_at_utc: string;
  min_app_version: string;
  releases: Record<string, ModelRelease>;
};
