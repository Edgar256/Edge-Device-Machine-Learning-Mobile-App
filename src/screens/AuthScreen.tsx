import React, {useCallback, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {login, signup} from '../auth/authApi';
import {saveAuthSession} from '../auth/authStorage';
import type {User} from '../auth/types';
import {
  HEALTH_FACILITIES,
  HEALTH_FACILITY_OTHER,
} from '../constants/healthFacilities';
import {JOB_TITLES, JOB_TITLE_OTHER} from '../constants/jobTitles';
import {AnimatedPressable} from '../components/AnimatedPressable';
import {AppLogo} from '../components/AppLogo';
import {FormField} from '../components/FormField';
import {PasswordField} from '../components/PasswordField';
import {SelectField} from '../components/SelectField';
import {shadow, theme} from '../theme';

type Mode = 'login' | 'register';

type Props = {
  onAuthenticated: (user: User) => void;
};

export function AuthScreen({onAuthenticated}: Props) {
  const [mode, setMode] = useState<Mode>('login');
  const [loading, setLoading] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [jobTitleChoice, setJobTitleChoice] = useState<string>(JOB_TITLES[0]);
  const [otherJobTitle, setOtherJobTitle] = useState('');
  const [healthFacilityChoice, setHealthFacilityChoice] = useState<string>(
    HEALTH_FACILITIES[0],
  );
  const [otherHealthFacilityName, setOtherHealthFacilityName] = useState('');

  const switchMode = useCallback((next: Mode) => {
    setMode(next);
    setPassword('');
    setConfirmPassword('');
  }, []);

  const handleLogin = useCallback(async () => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      Alert.alert('Missing fields', 'Enter your email and password.');
      return;
    }

    setLoading(true);
    try {
      const token = await login({
        email: trimmedEmail,
        password,
        remember_me: rememberMe,
      });
      await saveAuthSession(
        token.access_token,
        token.expires_in,
        token.remember_me,
        token.user,
      );
      onAuthenticated(token.user);
    } catch (error) {
      Alert.alert(
        'Login failed',
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      setLoading(false);
    }
  }, [email, onAuthenticated, password, rememberMe]);

  const handleRegister = useCallback(async () => {
    const trimmedEmail = email.trim();
    const healthFacilityName =
      healthFacilityChoice === HEALTH_FACILITY_OTHER
        ? otherHealthFacilityName.trim()
        : healthFacilityChoice;
    const jobTitle =
      jobTitleChoice === JOB_TITLE_OTHER
        ? otherJobTitle.trim()
        : jobTitleChoice;

    if (
      !firstName.trim() ||
      !lastName.trim() ||
      !trimmedEmail ||
      !phone.trim() ||
      !jobTitle ||
      !password
    ) {
      Alert.alert('Missing fields', 'Fill in all required registration fields.');
      return;
    }

    if (jobTitleChoice === JOB_TITLE_OTHER && !otherJobTitle.trim()) {
      Alert.alert('Job title required', 'Enter your job title.');
      return;
    }

    if (phone.trim().length < 5) {
      Alert.alert('Invalid phone', 'Phone number must be at least 5 characters.');
      return;
    }

    if (password.length < 8) {
      Alert.alert('Weak password', 'Password must be at least 8 characters.');
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert('Password mismatch', 'Password and confirmation do not match.');
      return;
    }

    setLoading(true);
    try {
      await signup({
        first_name: firstName,
        last_name: lastName,
        email: trimmedEmail,
        phone,
        job_title: jobTitle,
        health_facility_name: healthFacilityName || null,
        password,
      });
      setPassword('');
      setConfirmPassword('');
      setMode('login');
      Alert.alert(
        'Registration successful',
        'Your account was created. Sign in with your email and password.',
      );
    } catch (error) {
      Alert.alert(
        'Registration failed',
        error instanceof Error ? error.message : String(error),
      );
    } finally {
      setLoading(false);
    }
  }, [
    confirmPassword,
    email,
    firstName,
    healthFacilityChoice,
    jobTitleChoice,
    lastName,
    otherHealthFacilityName,
    otherJobTitle,
    password,
    phone,
  ]);

  const onSubmit = mode === 'login' ? handleLogin : handleRegister;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}>
          <View style={styles.hero}>
            <AppLogo width={80} />
            <Text style={styles.title}>
              {mode === 'login' ? 'Sign in' : 'Create account'}
            </Text>
            <Text style={styles.sub}>
              {mode === 'login'
                ? 'Access your Malaria Clinical Assistant account'
                : 'Register as a health worker to sync with the backend'}
            </Text>
          </View>

          <View style={styles.modeSegment}>
            <View style={styles.modeSegmentSlot}>
              <AnimatedPressable
                style={[
                  styles.modeSegmentBtn,
                  mode === 'login' && styles.modeSegmentBtnActive,
                ]}
                onPress={() => switchMode('login')}
                accessibilityRole="tab"
                accessibilityState={{selected: mode === 'login'}}
                scaleTo={0.98}>
                <Text
                  style={[
                    styles.modeSegmentText,
                    mode === 'login' && styles.modeSegmentTextActive,
                  ]}>
                  Sign in
                </Text>
              </AnimatedPressable>
            </View>
            <View style={styles.modeSegmentSlot}>
              <AnimatedPressable
                style={[
                  styles.modeSegmentBtn,
                  mode === 'register' && styles.modeSegmentBtnActive,
                ]}
                onPress={() => switchMode('register')}
                accessibilityRole="tab"
                accessibilityState={{selected: mode === 'register'}}
                scaleTo={0.98}>
                <Text
                  style={[
                    styles.modeSegmentText,
                    mode === 'register' && styles.modeSegmentTextActive,
                  ]}>
                  Register
                </Text>
              </AnimatedPressable>
            </View>
          </View>

          {mode === 'register' ? (
            <>
              <View style={styles.nameRow}>
                <View style={styles.nameField}>
                  <FormField
                    label="First Name"
                    value={firstName}
                    onChangeText={setFirstName}
                    autoCapitalize="words"
                    placeholder="Jane"
                  />
                </View>
                <View style={styles.nameField}>
                  <FormField
                    label="Last Name"
                    value={lastName}
                    onChangeText={setLastName}
                    autoCapitalize="words"
                    placeholder="Nurse"
                  />
                </View>
              </View>
              <FormField
                label="Phone"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+256700000001"
              />
              <SelectField
                label="Job Title"
                value={jobTitleChoice}
                options={[...JOB_TITLES, JOB_TITLE_OTHER]}
                onChange={setJobTitleChoice}
              />
              {jobTitleChoice === JOB_TITLE_OTHER ? (
                <FormField
                  label="Job Title"
                  value={otherJobTitle}
                  onChangeText={setOtherJobTitle}
                  autoCapitalize="words"
                  placeholder="Enter job title"
                />
              ) : null}
              <SelectField
                label="Health Facility Name (optional)"
                value={healthFacilityChoice}
                options={[...HEALTH_FACILITIES, HEALTH_FACILITY_OTHER]}
                onChange={setHealthFacilityChoice}
              />
              {healthFacilityChoice === HEALTH_FACILITY_OTHER ? (
                <FormField
                  label="Health Facility Name"
                  value={otherHealthFacilityName}
                  onChangeText={setOtherHealthFacilityName}
                  placeholder="Enter health facility name"
                />
              ) : null}
            </>
          ) : null}

          <FormField
            label="Email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="you@example.com"
          />
          <PasswordField
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder={mode === 'register' ? 'At least 8 characters' : 'Password'}
          />

          {mode === 'register' ? (
            <PasswordField
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="Re-enter password"
            />
          ) : (
            <AnimatedPressable
              style={styles.checkboxRow}
              onPress={() => setRememberMe(v => !v)}
              accessibilityRole="checkbox"
              accessibilityState={{checked: rememberMe}}
              scaleTo={0.98}>
              <View
                style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                {rememberMe ? <Text style={styles.checkmark}>✓</Text> : null}
              </View>
              <Text style={styles.checkboxLabel}>Remember me</Text>
            </AnimatedPressable>
          )}

          <AnimatedPressable
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
            onPress={onSubmit}
            disabled={loading}
            scaleTo={0.97}>
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitText}>
                {mode === 'login' ? 'Sign in' : 'Create account'}
              </Text>
            )}
          </AnimatedPressable>

          <Text style={styles.switchHint}>
            {mode === 'login'
              ? "Don't have an account? "
              : 'Already have an account? '}
            <Text
              style={styles.switchLink}
              onPress={() => switchMode(mode === 'login' ? 'register' : 'login')}>
              {mode === 'login' ? 'Register' : 'Sign in'}
            </Text>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {flex: 1, backgroundColor: theme.colors.bg},
  flex: {flex: 1},
  scroll: {flex: 1},
  scrollContent: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl + 8,
  },
  hero: {
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
  },
  title: {
    marginTop: theme.spacing.sm,
    fontSize: 24,
    fontWeight: '800',
    color: theme.colors.text,
    letterSpacing: -0.3,
  },
  sub: {
    marginTop: theme.spacing.xs + 2,
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: theme.spacing.md,
  },
  modeSegment: {
    flexDirection: 'row',
    backgroundColor: theme.colors.card,
    borderRadius: 999,
    padding: 4,
    marginBottom: theme.spacing.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...shadow.card,
  },
  modeSegmentSlot: {
    flex: 1,
  },
  modeSegmentBtn: {
    width: '100%',
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeSegmentBtnActive: {
    backgroundColor: theme.colors.primary,
  },
  modeSegmentText: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.textMuted,
    letterSpacing: 0.2,
  },
  modeSegmentTextActive: {
    color: '#fff',
    fontWeight: '700',
  },
  nameRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
  },
  nameField: {
    flex: 1,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm + 4,
    gap: theme.spacing.sm,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: theme.colors.primary,
    borderColor: theme.colors.primary,
  },
  checkmark: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    marginTop: -1,
  },
  checkboxLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: theme.colors.textSecondary,
  },
  submitBtn: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 18,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    ...shadow.button,
  },
  submitBtnDisabled: {
    opacity: 0.75,
  },
  submitText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  switchHint: {
    marginTop: theme.spacing.lg,
    textAlign: 'center',
    fontSize: 14,
    color: theme.colors.textMuted,
  },
  switchLink: {
    color: theme.colors.primaryDark,
    fontWeight: '700',
  },
});
