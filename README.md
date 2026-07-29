# Malaria clinical assist (bare React Native)

On-device malaria screening using a versioned **TFLite** model from the Edge Device ML project. Works fully offline; checks GitHub for model updates on launch.

## Prerequisites

- Node.js >= 22 (see `package.json` engines)
- Xcode + CocoaPods (iOS) or Android Studio / SDK (Android)

## Model assets

Bundled fallback: `assets/models/v1.0.0/` (`model.tflite`, `feature_spec.json`, `metadata.json`).

To refresh from the Edge Device project:

```bash
npm run sync-models
```

Or download from GitHub:

```
https://raw.githubusercontent.com/Edgar256/Optimised-Edge-Device-Machine-Learning-Model-For-Malaria-Diagnosis/dev/models/tflite/
```

## Run the app

```bash
cd mobile
npm install
cd ios && pod install && cd ..
npm start
# other terminal:
npm run ios
# or
npm run android
```

## Scripts

| Command | Description |
|--------|-------------|
| `npm start` | Metro bundler |
| `npm run ios` | Build and run iOS |
| `npm run android` | Build and run Android |
| `npm run sync-models` | Copy TFLite artifacts from Edge Device ML repo |
| `npm test` | Run unit tests (feature builder) |

## OTA model updates

On launch the app fetches `manifest.json` from GitHub (`dev` branch). If a newer semver is available and `min_app_version` is satisfied, it downloads and verifies `model.tflite` + `feature_spec.json` (SHA-256). Offline or failed updates keep the bundled/downloaded model.

## Privacy / scope

All inference runs **on-device**. No patient data is sent to a cloud API for prediction.
