import {Platform} from 'react-native';

const ANDROID_EMULATOR_FINGERPRINT_MARKERS = ['generic', 'unknown', 'test-keys'];
const ANDROID_EMULATOR_MODEL_MARKERS = ['google_sdk', 'emulator', 'android sdk built for'];

function isAndroidEmulator(): boolean {
  if (Platform.OS !== 'android') {
    return false;
  }

  const constants = Platform.constants;
  const fingerprint = (constants.Fingerprint ?? '').toLowerCase();
  const model = (constants.Model ?? '').toLowerCase();
  const brand = (constants.Brand ?? '').toLowerCase();
  const manufacturer = (constants.Manufacturer ?? '').toLowerCase();
  const product = String(
    (constants as {Product?: string}).Product ?? '',
  ).toLowerCase();

  if (ANDROID_EMULATOR_FINGERPRINT_MARKERS.some(marker => fingerprint.includes(marker))) {
    return true;
  }

  if (ANDROID_EMULATOR_MODEL_MARKERS.some(marker => model.includes(marker))) {
    return true;
  }

  if (brand === 'generic' && manufacturer === 'unknown') {
    return true;
  }

  if (product.includes('sdk') || product.includes('emulator')) {
    return true;
  }

  return false;
}

function isIosSimulator(): boolean {
  if (Platform.OS !== 'ios') {
    return false;
  }

  const constants = Platform.constants as {simulator?: boolean};
  return constants.simulator === true;
}

/**
 * True when the app runs on a physical phone/tablet (not an emulator/simulator).
 * Emulators and simulators use API_URL from .env; physical devices use PRODUCTION_API_URL.
 */
export function isPhysicalDevice(): boolean {
  if (Platform.OS === 'android') {
    return !isAndroidEmulator();
  }

  if (Platform.OS === 'ios') {
    return !isIosSimulator();
  }

  return true;
}
