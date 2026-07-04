import React, {useEffect, useState} from 'react';
import {ActivityIndicator, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {PatientPayload, predictSimulated, PredictResponse} from '../api';
import {
  DiagnosisProgress,
  runDiagnosisProgress,
} from '../components/DiagnosisProgress';
import {theme} from '../theme';

type Props = {
  body: PatientPayload;
  onComplete: (result: PredictResponse) => void;
  onError: (message: string) => void;
};

export function DiagnosisProgressScreen({body, onComplete, onError}: Props) {
  const [stepIndex, setStepIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const [out] = await Promise.all([
          predictSimulated(body),
          runDiagnosisProgress((step, pct) => {
            if (!cancelled) {
              setStepIndex(step);
              setProgress(pct);
            }
          }),
        ]);
        if (cancelled) return;
        setProgress(100);
        if (!cancelled) onComplete(out);
      } catch (e) {
        if (!cancelled) {
          onError(e instanceof Error ? e.message : String(e));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [body, onComplete, onError]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.container}>
        <View style={styles.hero}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.heroTitle}>Analysing patient data</Text>
          <Text style={styles.heroSub}>
            Please wait while the model processes the submission
          </Text>
        </View>
        <DiagnosisProgress stepIndex={stepIndex} progress={progress} fullScreen />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: theme.spacing.lg,
  },
  hero: {
    alignItems: 'center',
    marginBottom: theme.spacing.xl,
  },
  heroTitle: {
    marginTop: theme.spacing.lg,
    fontSize: 24,
    fontWeight: '800',
    color: theme.colors.text,
    textAlign: 'center',
    letterSpacing: -0.3,
  },
  heroSub: {
    marginTop: theme.spacing.sm,
    fontSize: 15,
    lineHeight: 22,
    color: theme.colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: theme.spacing.md,
  },
});
