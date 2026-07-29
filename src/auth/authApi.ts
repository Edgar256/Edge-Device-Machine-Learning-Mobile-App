import {Platform} from 'react-native';
import {getApiBaseUrl} from '../config/apiBaseUrl';
import type {LoginPayload, SignupPayload, TokenResponse, User} from './types';

function networkHelpMessage(url: string): string {
  if (Platform.OS === 'android') {
    return (
      `Cannot reach ${url}. ` +
      'Emulator: keep API_URL=http://localhost:8000 in .env (auto-mapped to 10.0.2.2). ' +
      'Physical device: uses PRODUCTION_API_URL automatically (Render).'
    );
  }
  return (
    `Cannot reach ${url}. ` +
    'Check that the backend is running. Emulators use API_URL; physical devices use PRODUCTION_API_URL.'
  );
}

function authUnavailableMessage(url: string): string {
  return (
    `This server does not support login (${url}). ` +
    'The Render deployment needs the latest backend with DATABASE_URL and JWT_SECRET configured, then redeployed. ' +
    'For local development, use a dev build with API_URL in .env and run: python main.py serve-api'
  );
}

function methodNotAllowedMessage(url: string, path: string): string {
  return (
    `Method not allowed for ${url}${path}. ` +
    'Check that API_URL / PRODUCTION_API_URL do not end with /v1 ' +
    '(paths already include /v1/...).'
  );
}

async function parseErrorMessage(res: Response, path: string): Promise<string> {
  if (res.status === 405 && path.startsWith('/v1/auth')) {
    return methodNotAllowedMessage(getApiBaseUrl(), path);
  }

  if (res.status === 404 && path.startsWith('/v1/auth')) {
    return authUnavailableMessage(getApiBaseUrl());
  }

  try {
    const body = (await res.json()) as {detail?: unknown};
    const {detail} = body;
    if (typeof detail === 'string') {
      if (res.status === 404 && detail.toLowerCase().includes('not found')) {
        return authUnavailableMessage(getApiBaseUrl());
      }
      if (res.status === 405) {
        return methodNotAllowedMessage(getApiBaseUrl(), path);
      }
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

async function request<T>(
  path: string,
  init?: RequestInit,
  token?: string,
): Promise<T> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(init?.body ? {'Content-Type': 'application/json'} : {}),
    ...(init?.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const url = `${getApiBaseUrl()}${path}`;

  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers,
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
    throw new Error(await parseErrorMessage(res, path));
  }

  return res.json() as Promise<T>;
}

export async function login(payload: LoginPayload): Promise<TokenResponse> {
  return request<TokenResponse>('/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
      remember_me: payload.remember_me,
    }),
  });
}

export async function signup(payload: SignupPayload): Promise<TokenResponse> {
  const body: Record<string, string> = {
    first_name: payload.first_name.trim(),
    last_name: payload.last_name.trim(),
    email: payload.email.trim().toLowerCase(),
    phone: payload.phone.trim(),
    job_title: payload.job_title.trim(),
    password: payload.password,
  };

  if (payload.health_facility_name?.trim()) {
    body.health_facility_name = payload.health_facility_name.trim();
  }

  return request<TokenResponse>('/v1/auth/signup', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function getCurrentUser(token: string): Promise<User> {
  return request<User>('/v1/auth/me', {method: 'GET'}, token);
}
