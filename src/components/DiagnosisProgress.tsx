import React, {useEffect, useRef} from 'react';
import {Animated, StyleSheet, Text, View} from 'react-native';
import {shadow, theme} from '../theme';

export const DIAGNOSIS_STEPS = [
  'Processing your data',
  'Validating data integrity and checking for anomalies',
  'Cleaning and preparing data for analysis',
  'Executing machine learning model inference',
] as const;

export const DIAGNOSIS_TOTAL_MS = 4000;
export const STEP_DURATION_MS = DIAGNOSIS_TOTAL_MS / DIAGNOSIS_STEPS.length;

type Props = {
  stepIndex: number;
  progress: number;
  fullScreen?: boolean;
};

export function DiagnosisProgress({stepIndex, progress, fullScreen}: Props) {
  const barWidth = useRef(new Animated.Value(0)).current;
  const messageOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(barWidth, {
      toValue: progress,
      duration: STEP_DURATION_MS,
      useNativeDriver: false,
    }).start();
  }, [barWidth, progress]);

  useEffect(() => {
    messageOpacity.setValue(0);
    Animated.timing(messageOpacity, {
      toValue: 1,
      duration: 280,
      useNativeDriver: true,
    }).start();
  }, [messageOpacity, stepIndex]);

  const widthInterpolated = barWidth.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[styles.card, fullScreen && styles.cardFullScreen]}>
      <View style={styles.header}>
        <Text style={styles.title}>Running diagnosis</Text>
        <Text style={styles.percent}>{Math.round(progress)}%</Text>
      </View>
      <View style={styles.track}>
        <Animated.View style={[styles.fill, {width: widthInterpolated}]} />
      </View>
      <Animated.Text style={[styles.message, {opacity: messageOpacity}]}>
        {DIAGNOSIS_STEPS[stepIndex]}
      </Animated.Text>
      <Text style={styles.stepCounter}>
        Step {stepIndex + 1} of {DIAGNOSIS_STEPS.length}
      </Text>
    </View>
  );
}

export async function runDiagnosisProgress(
  onUpdate: (stepIndex: number, progress: number) => void,
): Promise<void> {
  for (let i = 0; i < DIAGNOSIS_STEPS.length; i++) {
    onUpdate(i, i * 25);
    await new Promise<void>(resolve => setTimeout(resolve, STEP_DURATION_MS));
    onUpdate(i, (i + 1) * 25);
  }
}

const styles = StyleSheet.create({
  card: {
    marginTop: theme.spacing.lg,
    padding: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    backgroundColor: theme.colors.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...shadow.card,
  },
  cardFullScreen: {
    marginTop: 0,
    padding: theme.spacing.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm + 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text,
  },
  percent: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.colors.primary,
  },
  track: {
    height: 8,
    borderRadius: 999,
    backgroundColor: theme.colors.bg,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: theme.colors.primary,
  },
  message: {
    marginTop: theme.spacing.md,
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.textSecondary,
    fontWeight: '500',
  },
  stepCounter: {
    marginTop: theme.spacing.sm,
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
