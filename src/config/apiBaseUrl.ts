import {Platform} from 'react-native';
import {API_URL, PRODUCTION_API_URL} from './env.generated';
import {isPhysicalDevice} from './isPhysicalDevice';

/**
 * Normalize base URL: strip trailing slashes and a trailing `/v1` so callers can
 * safely append paths like `/v1/auth/login` without doubling the version prefix.
 */
function normalizeApiBaseUrl(raw: string): string {
  return raw
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/v1$/i, '');
}

/**
 * Resolves the API base URL for the current platform and device type.
 *
 * - Dev builds (__DEV__): always API_URL (emulator/simulator/physical on LAN)
 * - Release on emulator/simulator: API_URL, with Android localhost → 10.0.2.2
 * - Release on physical device: PRODUCTION_API_URL (Render)
 *
 * Base URLs must be the host only (no `/v1` suffix). Request paths already include `/v1/...`.
 */
export function getApiBaseUrl(): string {
  if (!__DEV__ && isPhysicalDevice()) {
    const production = normalizeApiBaseUrl(PRODUCTION_API_URL || '');
    if (!production) {
      throw new Error(
        'PRODUCTION_API_URL is not configured. Set it in your .env file.',
      );
    }
    return production;
  }

  let url = normalizeApiBaseUrl(API_URL || '');
  if (!url) {
    throw new Error('API_URL is not configured. Set it in your .env file.');
  }

  if (Platform.OS === 'android') {
    url = url
      .replace('://localhost', '://10.0.2.2')
      .replace('://127.0.0.1', '://10.0.2.2');
  }

  return url;
}
