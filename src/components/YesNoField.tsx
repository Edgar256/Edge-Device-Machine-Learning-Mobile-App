import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {theme} from '../theme';
import {AnimatedPressable} from './AnimatedPressable';

type Props = {
  label: string;
  value: string;
  onChange: (v: 'Yes' | 'No') => void;
};

export function YesNoField({label, value, onChange}: Props) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        <View style={styles.btnSlot}>
          <AnimatedPressable
            style={[styles.btn, value === 'Yes' && styles.btnYesSelected]}
            onPress={() => onChange('Yes')}
            accessibilityRole="button"
            accessibilityState={{selected: value === 'Yes'}}>
            <Text
              style={[styles.btnText, value === 'Yes' && styles.btnTextSelected]}>
              Yes
            </Text>
          </AnimatedPressable>
        </View>
        <View style={styles.btnSlot}>
          <AnimatedPressable
            style={[styles.btn, value === 'No' && styles.btnNoSelected]}
            onPress={() => onChange('No')}
            accessibilityRole="button"
            accessibilityState={{selected: value === 'No'}}>
            <Text
              style={[styles.btnText, value === 'No' && styles.btnTextSelected]}>
              No
            </Text>
          </AnimatedPressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {marginBottom: theme.spacing.sm + 4},
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs + 2,
  },
  row: {
    flexDirection: 'row',
    width: '100%',
    gap: theme.spacing.sm,
  },
  btnSlot: {
    flex: 1,
    minWidth: 0,
    borderRadius: 999,
    overflow: 'hidden',
  },
  btn: {
    width: '100%',
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: 999,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: theme.colors.bg,
  },
  btnYesSelected: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  btnNoSelected: {
    backgroundColor: theme.colors.textSecondary,
    borderColor: theme.colors.textSecondary,
  },
  btnText: {fontSize: 15, fontWeight: '600', color: theme.colors.textSecondary},
  btnTextSelected: {color: '#fff'},
});
