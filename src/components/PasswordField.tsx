import React, {useState} from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import {Eye, EyeOff} from 'lucide-react-native';
import {theme} from '../theme';

type Props = Omit<TextInputProps, 'secureTextEntry'> & {
  label: string;
};

export function PasswordField({label, style, onFocus, onBlur, ...rest}: Props) {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputRow}>
        <TextInput
          style={[
            styles.input,
            focused && styles.inputFocused,
            styles.inputWithIcon,
            style,
          ]}
          placeholderTextColor={theme.colors.textMuted}
          secureTextEntry={!visible}
          onFocus={e => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={e => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        <Pressable
          style={styles.toggle}
          onPress={() => setVisible(v => !v)}
          accessibilityRole="button"
          accessibilityLabel={visible ? 'Hide password' : 'Show password'}
          hitSlop={8}>
          {visible ? (
            <EyeOff size={20} color={theme.colors.textMuted} strokeWidth={2} />
          ) : (
            <Eye size={20} color={theme.colors.textMuted} strokeWidth={2} />
          )}
        </Pressable>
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
    letterSpacing: 0.1,
  },
  inputRow: {
    position: 'relative',
    justifyContent: 'center',
  },
  input: {
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 13,
    fontSize: 16,
    color: theme.colors.text,
    backgroundColor: theme.colors.bg,
  },
  inputWithIcon: {
    paddingRight: 48,
  },
  inputFocused: {
    borderColor: theme.colors.borderFocus,
    backgroundColor: theme.colors.card,
  },
  toggle: {
    position: 'absolute',
    right: theme.spacing.md,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
