import React, {useEffect, useRef} from 'react';
import {Animated, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {PredictResponse} from '../api';
import {AnimatedPressable} from '../components/AnimatedPressable';
import {shadow, theme} from '../theme';

type Props = {
  result: PredictResponse;
  onNewDiagnosis: () => void;
};

export function DiagnosisResultScreen({result, onNewDiagnosis}: Props) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(24)).current;
  const isMalaria = result.label === 'Malaria';

  useEffect(() => {
    opacity.setValue(0);
    translateY.setValue(24);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 450,
        useNativeDriver: true,
      }),
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        speed: 14,
        bounciness: 6,
      }),
    ]).start();
  }, [opacity, translateY]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}>
        <Text style={styles.screenTitle}>Diagnosis complete</Text>
        <Animated.View
          style={[
            styles.resultBox,
            isMalaria ? styles.resultMalaria : styles.resultClear,
            {opacity, transform: [{translateY}]},
          ]}>
          <Text style={styles.resultLabel}>AI Prediction</Text>
          <Text style={[styles.resultMain, isMalaria && styles.resultMainAlert]}>
            {result.label}
          </Text>
          {result.model_version ? (
            <Text style={styles.modelMeta}>Model v{result.model_version}</Text>
          ) : null}
          <View style={styles.resultStats}>
            <View style={styles.statPill}>
              <Text style={styles.statLabel}>Confidence</Text>
              <Text style={styles.statValue}>
                {(result.confidence * 100).toFixed(1)}%
              </Text>
            </View>
            <View style={styles.statPill}>
              <Text style={styles.statLabel}>P(malaria)</Text>
              <Text style={styles.statValue}>
                {(result.proba_malaria * 100).toFixed(1)}%
              </Text>
            </View>
          </View>
          {isMalaria ? (
            <View style={styles.nextStepsBox}>
              <Text style={styles.nextStepsTitle}>Recommended next steps</Text>
              <Text style={styles.nextStepsItem}>
                1. Run confirmatory tests using RDT or Microscopy
              </Text>
              <Text style={styles.nextStepsItem}>
                2. Administer appropriate antimalarial drugs
              </Text>
            </View>
          ) : null}
        </Animated.View>
        <AnimatedPressable style={styles.button} onPress={onNewDiagnosis} scaleTo={0.97}>
          <Text style={styles.buttonText}>New diagnosis</Text>
        </AnimatedPressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: theme.colors.bg},
  scroll: {
    flexGrow: 1,
    padding: theme.spacing.lg,
    justifyContent: 'center',
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.text,
    textAlign: 'center',
    marginBottom: theme.spacing.lg,
    letterSpacing: -0.4,
  },
  resultBox: {
    padding: theme.spacing.lg,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    ...shadow.card,
  },
  resultClear: {
    backgroundColor: theme.colors.successLight,
    borderColor: '#A7F3D0',
  },
  resultMalaria: {
    backgroundColor: theme.colors.dangerLight,
    borderColor: '#FECACA',
  },
  resultLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  resultMain: {
    fontSize: 28,
    fontWeight: '800',
    marginTop: theme.spacing.xs,
    color: theme.colors.success,
    letterSpacing: -0.5,
  },
  resultMainAlert: {color: theme.colors.danger},
  modelMeta: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textMuted,
    marginTop: theme.spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  resultStats: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
  },
  statPill: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: theme.radius.sm,
    padding: theme.spacing.sm + 4,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text,
    marginTop: 2,
  },
  nextStepsBox: {
    marginTop: theme.spacing.md,
    padding: theme.spacing.md,
    borderRadius: theme.radius.sm,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  nextStepsTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.danger,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: theme.spacing.sm,
  },
  nextStepsItem: {
    fontSize: 14,
    lineHeight: 21,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
  },
  button: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 18,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    marginTop: theme.spacing.lg,
    ...shadow.button,
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
