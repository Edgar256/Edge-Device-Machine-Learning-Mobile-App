import AsyncStorage from '@react-native-async-storage/async-storage';
import type {AuthSession, User} from './types';

const SESSION_KEY = '@malaria/auth_session';
const ONBOARDING_KEY = '@malaria/onboarding_complete';

export async function loadAuthSession(): Promise<AuthSession | null> {
  const raw = await AsyncStorage.getItem(SESSION_KEY);
  if (!raw) {
    return null;
  }

  try {
    const session = JSON.parse(raw) as AuthSession;
    if (!session.accessToken || !session.user) {
      return null;
    }
    if (session.expiresAt > 0 && Date.now() >= session.expiresAt) {
      await clearAuthSession();
      return null;
    }
    return session;
  } catch {
    await clearAuthSession();
    return null;
  }
}

export async function saveAuthSession(
  accessToken: string,
  expiresIn: number,
  rememberMe: boolean,
  user: User,
): Promise<AuthSession> {
  const session: AuthSession = {
    accessToken,
    expiresAt: Date.now() + expiresIn * 1000,
    rememberMe,
    user,
  };
  await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(session));
  return session;
}

export async function clearAuthSession(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_KEY);
}

export async function isOnboardingComplete(): Promise<boolean> {
  return (await AsyncStorage.getItem(ONBOARDING_KEY)) === 'true';
}

export async function setOnboardingComplete(): Promise<void> {
  await AsyncStorage.setItem(ONBOARDING_KEY, 'true');
}
