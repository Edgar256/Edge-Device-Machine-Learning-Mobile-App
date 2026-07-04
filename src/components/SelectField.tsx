import React, {useState} from 'react';
import {
  FlatList,
  Modal,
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
  options: string[];
  onChange: (v: string) => void;
};

export function SelectField({label, value, options, onChange}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <AnimatedPressable style={styles.box} onPress={() => setOpen(true)}>
        <Text style={styles.value}>{value}</Text>
        <Text style={styles.chevron}>▾</Text>
      </AnimatedPressable>
      <Modal visible={open} transparent animationType="fade">
        <View style={styles.modalRoot}>
          <TouchableWithoutFeedback onPress={() => setOpen(false)}>
            <View style={styles.backdrop} />
          </TouchableWithoutFeedback>
          <View style={styles.sheetWrap} pointerEvents="box-none">
            <View style={styles.sheet}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <FlatList
                data={options}
                keyExtractor={item => item}
                keyboardShouldPersistTaps="handled"
                renderItem={({item}) => (
                  <AnimatedPressable
                    style={[styles.row, item === value && styles.rowSelected]}
                    onPress={() => {
                      onChange(item);
                      setOpen(false);
                    }}>
                    <Text
                      style={[
                        styles.rowText,
                        item === value && styles.rowTextSelected,
                      ]}>
                      {item}
                    </Text>
                  </AnimatedPressable>
                )}
              />
            </View>
          </View>
        </View>
      </Modal>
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
  chevron: {fontSize: 14, color: theme.colors.textMuted},
  modalRoot: {flex: 1},
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheetWrap: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
  },
  sheet: {
    marginHorizontal: theme.spacing.md,
    marginBottom: theme.spacing.xl,
    maxHeight: '70%',
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    ...shadow.card,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: theme.spacing.sm,
    color: theme.colors.text,
  },
  row: {
    paddingVertical: 14,
    paddingHorizontal: theme.spacing.sm,
    borderRadius: theme.radius.sm,
    marginBottom: 4,
  },
  rowSelected: {backgroundColor: theme.colors.primaryLight},
  rowText: {fontSize: 16, color: theme.colors.text},
  rowTextSelected: {color: theme.colors.primaryDark, fontWeight: '700'},
});
