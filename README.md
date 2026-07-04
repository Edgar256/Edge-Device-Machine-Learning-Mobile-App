# Malaria clinical assist (bare React Native)

This folder is a **React Native CLI** app (no Expo). It mirrors the Streamlit fields and calls a small **FastAPI** server that loads the trained `joblib` model from `../malaria_model`.

## Prerequisites

- Node.js >= 22 (see `package.json` engines)
- Xcode + CocoaPods (iOS) or Android Studio / SDK (Android)
- Python venv in `../malaria_model` with `requirements.txt` installed (includes `fastapi`, `uvicorn`)

## 1) Start the predict API (on the same machine or a clinic laptop)

From `malaria_model` with the virtual environment active:

```bash
cd ../malaria_model
source .venv/bin/activate
uvicorn api_server:app --host 0.0.0.0 --port 8765
```

Ensure `models/malaria_best_model.joblib` exists (`python src/train.py` if needed).

## 2) Point the app at the API

Edit `src/config.ts`:

- **iOS Simulator** on the same Mac as the API: default `http://127.0.0.1:8765` is fine.
- **Android emulator**: default uses `http://10.0.2.2:8765` (host loopback).
- **Physical phone**: set `API_BASE_URL` to `http://<your-computer-LAN-IP>:8765` (same Wi‑Fi as the laptop running uvicorn).

## 3) Run the mobile app

```bash
cd mobile
npm install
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

## Privacy / scope

The app sends the form JSON to your **self-hosted** API only. There is no cloud service in this template.
