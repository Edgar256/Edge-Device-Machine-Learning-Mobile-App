import DateTimePicker, {
  DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import React, {useCallback, useMemo, useState} from 'react';
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import {shadow, theme} from '../theme';
import {AnimatedPressable} from './AnimatedPressable';

type Props = {
  label: string;
  value: string;
  onChange: (isoDate: string) => void;
  maximumDate?: Date;
  minimumDate?: Date;
};

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseIsoDate(iso: string): Date | null {
  const raw = iso.trim();
  if (!raw) {
    return null;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const parsed = new Date(year, month, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

function formatDisplayDate(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) {
    return '';
  }
  return parsed.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function clampDate(date: Date, min?: Date, max?: Date): Date {
  let next = date;
  if (min && next < min) {
    next = min;
  }
  if (max && next > max) {
    next = max;
  }
  return next;
}

export function DateField({
  label,
  value,
  onChange,
  maximumDate,
  minimumDate,
}: Props) {
  const [open, setOpen] = useState(false);
  const [pendingDate, setPendingDate] = useState<Date>(() => {
    const parsed = parseIsoDate(value);
    return clampDate(parsed ?? new Date(), minimumDate, maximumDate);
  });

  const displayValue = useMemo(() => formatDisplayDate(value), [value]);

  const openPicker = useCallback(() => {
    const parsed = parseIsoDate(value);
    setPendingDate(clampDate(parsed ?? new Date(), minimumDate, maximumDate));
    setOpen(true);
  }, [maximumDate, minimumDate, value]);

  const closePicker = useCallback(() => {
    setOpen(false);
  }, []);

  const commitDate = useCallback(() => {
    onChange(toIsoDate(pendingDate));
    setOpen(false);
  }, [onChange, pendingDate]);

  const handleAndroidChange = useCallback(
    (event: DateTimePickerEvent, selectedDate?: Date) => {
      setOpen(false);
      if (event.type === 'set' && selectedDate) {
        onChange(toIsoDate(clampDate(selectedDate, minimumDate, maximumDate)));
      }
    },
    [maximumDate, minimumDate, onChange],
  );

  const handleIosChange = useCallback(
    (_event: DateTimePickerEvent, selectedDate?: Date) => {
      if (selectedDate) {
        setPendingDate(clampDate(selectedDate, minimumDate, maximumDate));
      }
    },
    [maximumDate, minimumDate],
  );

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <AnimatedPressable style={styles.box} onPress={openPicker}>
        <Text style={[styles.value, !displayValue && styles.placeholder]}>
          {displayValue || 'Select date'}
        </Text>
        <Text style={styles.chevron}>▾</Text>
      </AnimatedPressable>

      {Platform.OS === 'android' && open ? (
        <DateTimePicker
          value={pendingDate}
          mode="date"
          display="default"
          maximumDate={maximumDate}
          minimumDate={minimumDate}
          onChange={handleAndroidChange}
        />
      ) : null}

      {Platform.OS === 'ios' ? (
        <Modal visible={open} transparent animationType="fade">
          <View style={styles.modalRoot}>
            <TouchableWithoutFeedback onPress={closePicker}>
              <View style={styles.backdrop} />
            </TouchableWithoutFeedback>
            <View style={styles.sheetWrap} pointerEvents="box-none">
              <View style={styles.sheet}>
                <View style={styles.sheetHeader}>
                  <Text style={styles.sheetTitle}>{label}</Text>
                  <View style={styles.sheetActions}>
                    <AnimatedPressable onPress={closePicker}>
                      <Text style={styles.actionSecondary}>Cancel</Text>
                    </AnimatedPressable>
                    <AnimatedPressable onPress={commitDate}>
                      <Text style={styles.actionPrimary}>Done</Text>
                    </AnimatedPressable>
                  </View>
                </View>
                <DateTimePicker
                  value={pendingDate}
                  mode="date"
                  display="spinner"
                  maximumDate={maximumDate}
                  minimumDate={minimumDate}
                  onChange={handleIosChange}
                  style={styles.picker}
                />
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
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
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 13,
    backgroundColor: theme.colors.bg,
  },
  value: {fontSize: 16, color: theme.colors.text, fontWeight: '500'},
  placeholder: {color: theme.colors.textMuted, fontWeight: '400'},
  chevron: {fontSize: 14, color: theme.colors.textMuted},
  modalRoot: {flex: 1},
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheetWrap: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
  },
  sheet: {
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.xl,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    ...shadow.card,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.xs,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.text,
    flex: 1,
  },
  sheetActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
  },
  actionSecondary: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  actionPrimary: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.primaryDark,
  },
  picker: {
    height: 216,
  },
});
