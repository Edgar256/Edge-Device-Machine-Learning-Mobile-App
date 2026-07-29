/**
 * Malaria Clinical Assistant — bare React Native (no Expo).
 * On-device TFLite inference with versioned OTA model updates.
 *
 * @format
 */

import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {WelcomeScreens} from './src/components/WelcomeScreens';
import {AuthScreen} from './src/screens/AuthScreen';
import {MainApp} from './src/screens/MainApp';
import {getCurrentUser} from './src/auth/authApi';
import {
  clearAuthSession,
  isOnboardingComplete,
  loadAuthSession,
  saveAuthSession,
  setOnboardingComplete,
} from './src/auth/authStorage';
import type {User} from './src/auth/types';
import {initDatabase} from './src/db/database';
import {theme} from './src/theme';

type AppPhase = 'loading' | 'welcome' | 'auth' | 'app';

function App() {
  const [phase, setPhase] = useState<AppPhase>('loading');
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      await initDatabase().catch(() => undefined);

      const onboarded = await isOnboardingComplete();
      const session = await loadAuthSession();

      if (session) {
        try {
          const freshUser = await getCurrentUser(session.accessToken);
          if (!cancelled) {
            await saveAuthSession(
              session.accessToken,
              Math.max(0, Math.floor((session.expiresAt - Date.now()) / 1000)),
              session.rememberMe,
              freshUser,
            );
            setUser(freshUser);
          }
        } catch {
          if (!cancelled && session.expiresAt > Date.now()) {
            setUser(session.user);
          }
        }
      }

      if (!cancelled) {
        if (!onboarded) {
          setPhase('welcome');
        } else if (session && session.expiresAt > Date.now()) {
          setPhase('app');
        } else {
          setPhase('auth');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleWelcomeComplete = useCallback(async () => {
    await setOnboardingComplete();
    const session = await loadAuthSession();
    if (session && session.expiresAt > Date.now()) {
      setUser(session.user);
      setPhase('app');
    } else {
      setPhase('auth');
    }
  }, []);

  const handleAuthenticated = useCallback((authenticatedUser: User) => {
    setUser(authenticatedUser);
    setPhase('app');
  }, []);

  const handleLogout = useCallback(async () => {
    await clearAuthSession();
    setUser(null);
    setPhase('auth');
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        {phase === 'loading' ? (
          <View style={styles.boot}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : phase === 'welcome' ? (
          <WelcomeScreens onComplete={handleWelcomeComplete} />
        ) : phase === 'auth' ? (
          <AuthScreen onAuthenticated={handleAuthenticated} />
        ) : (
          <MainApp user={user} onLogout={handleLogout} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: theme.colors.bg},
  boot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default App;
