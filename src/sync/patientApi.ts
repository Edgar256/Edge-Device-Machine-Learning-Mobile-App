import {Platform} from 'react-native';
import {getApiBaseUrl} from '../config/apiBaseUrl';
import type {PatientCreateBody} from './recordMapper';

function networkHelpMessage(url: string): string {
  if (Platform.OS === 'android') {
    return (
      `Cannot reach ${url}. ` +
      'Emulator: keep API_URL=http://localhost:8000 in .env. ' +
      'Physical device: uses PRODUCTION_API_URL automatically (Render).'
    );
  }
  return `Cannot reach ${url}. Check your network connection and backend availability.`;
}

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as {detail?: unknown};
    const {detail} = body;
    if (typeof detail === 'string') {
      return detail;
    }
    if (Array.isArray(detail)) {
      return detail
        .map(item => {
          if (typeof item === 'object' && item && 'msg' in item) {
            return String((item as {msg: string}).msg);
          }
          return JSON.stringify(item);
        })
        .join('\n');
    }
  } catch {
    // ignore JSON parse errors
  }
  return `Request failed (${res.status})`;
}

export type ServerStatus = 'connected' | 'offline' | 'unknown';

export async function checkServerStatus(): Promise<ServerStatus> {
  const url = `${getApiBaseUrl()}/health`;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(url, {signal: controller.signal});
    clearTimeout(timeout);
    return res.ok ? 'connected' : 'unknown';
  } catch {
    return 'offline';
  }
}

export async function createPatient(
  token: string,
  payload: PatientCreateBody,
): Promise<void> {
  const url = `${getApiBaseUrl()}/v1/patients`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : String(error);
    if (message.toLowerCase().includes('network request failed')) {
      throw new Error(networkHelpMessage(getApiBaseUrl()));
    }
    throw error;
  }

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
}

export async function submitPendingRecords(
  token: string,
  records: {id: string; payload: PatientCreateBody}[],
): Promise<{submittedIds: string[]; failed: {id: string; error: string}[]}> {
  const submittedIds: string[] = [];
  const failed: {id: string; error: string}[] = [];

  for (const record of records) {
    try {
      await createPatient(token, record.payload);
      submittedIds.push(record.id);
    } catch (error) {
      failed.push({
        id: record.id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  return {submittedIds, failed};
}
