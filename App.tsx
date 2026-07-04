/**
 * Malaria clinical assist — bare React Native (no Expo).
 * Uses a local simulated predictor (no backend required).
 *
 * @format
 */

import React, {useCallback, useState} from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';
import {PredictResponse, PatientPayload} from './src/api';
import {AnimatedPressable} from './src/components/AnimatedPressable';
import {FormField} from './src/components/FormField';
import {SectionCard} from './src/components/SectionCard';
import {SelectField} from './src/components/SelectField';
import {YesNoField} from './src/components/YesNoField';
import {WelcomeScreens} from './src/components/WelcomeScreens';
import {DiagnosisProgressScreen} from './src/screens/DiagnosisProgressScreen';
import {DiagnosisResultScreen} from './src/screens/DiagnosisResultScreen';
import {shadow, theme} from './src/theme';

const GENDER = ['Male', 'Female'] as const;
const SEASON = ['Dry', 'Rainy'] as const;

type DiagnosisScreen = 'form' | 'progress' | 'result';

function App() {
  const [onboardingComplete, setOnboardingComplete] = useState(false);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        {onboardingComplete ? <DiagnosisFlow /> : (
          <WelcomeScreens onComplete={() => setOnboardingComplete(true)} />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function DiagnosisFlow() {
  const [screen, setScreen] = useState<DiagnosisScreen>('form');
  const [pendingBody, setPendingBody] = useState<PatientPayload | null>(null);
  const [result, setResult] = useState<PredictResponse | null>(null);

  const handleProgressComplete = useCallback((out: PredictResponse) => {
    setResult(out);
    setScreen('result');
  }, []);

  const handleProgressError = useCallback((message: string) => {
    Alert.alert('Prediction failed', message);
    setScreen('form');
    setPendingBody(null);
  }, []);

  const handleNewDiagnosis = useCallback(() => {
    setResult(null);
    setPendingBody(null);
    setScreen('form');
  }, []);

  if (screen === 'progress' && pendingBody) {
    return (
      <DiagnosisProgressScreen
        body={pendingBody}
        onComplete={handleProgressComplete}
        onError={handleProgressError}
      />
    );
  }

  if (screen === 'result' && result) {
    return (
      <DiagnosisResultScreen result={result} onNewDiagnosis={handleNewDiagnosis} />
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <MalariaForm
        onRunDiagnosis={body => {
          setPendingBody(body);
          setScreen('progress');
        }}
      />
    </KeyboardAvoidingView>
  );
}

function MalariaForm({onRunDiagnosis}: {onRunDiagnosis: (body: PatientPayload) => void}) {
  const [patientId, setPatientId] = useState('');
  const [healthFacilityName, setHealthFacilityName] = useState('');
  const [dateOfVisit, setDateOfVisit] = useState('');

  const [age, setAge] = useState('25');
  const [gender, setGender] = useState<string>(GENDER[0]);
  const [geographicalZone, setGeographicalZone] = useState('');

  const [fever, setFever] = useState('No');
  const [headache, setHeadache] = useState('No');
  const [chills, setChills] = useState('No');
  const [vomiting, setVomiting] = useState('No');
  const [fatigue, setFatigue] = useState('No');
  const [otherSymptoms, setOtherSymptoms] = useState('');

  const [feverDurationDays, setFeverDurationDays] = useState('');
  const [anemiaSigns, setAnemiaSigns] = useState('No');

  const [seasonOfVisit, setSeasonOfVisit] = useState('Dry');
  const [recentTravel, setRecentTravel] = useState('No');
  const [exposureRisk, setExposureRisk] = useState('No');
  const [householdMalariaHistory, setHouseholdMalariaHistory] = useState('No');

  const onDiagnose = useCallback(() => {
    const ageNum = parseInt(age, 10);
    if (Number.isNaN(ageNum) || ageNum < 0 || ageNum > 120) {
      Alert.alert('Invalid age', 'Enter age between 0 and 120.');
      return;
    }

    const fd = parseFloat(feverDurationDays);
    const feverDuration =
      feverDurationDays.trim() === '' || Number.isNaN(fd) || fd < 0
        ? null
        : fd;

    onRunDiagnosis({
      patient_id: patientId.trim(),
      health_facility_name: healthFacilityName.trim(),
      date_of_visit: dateOfVisit.trim(),
      age: ageNum,
      gender,
      geographical_zone: geographicalZone.trim(),
      fever,
      headache,
      chills,
      vomiting,
      fatigue,
      other_symptoms: otherSymptoms.trim() || null,
      fever_duration_days: feverDuration,
      anemia_signs: anemiaSigns,
      season_of_visit: seasonOfVisit,
      recent_travel: recentTravel,
      exposure_risk: exposureRisk,
      household_malaria_history: householdMalariaHistory,
    });
  }, [
    onRunDiagnosis,
    patientId,
    healthFacilityName,
    dateOfVisit,
    age,
    gender,
    geographicalZone,
    fever,
    headache,
    chills,
    vomiting,
    fatigue,
    otherSymptoms,
    feverDurationDays,
    anemiaSigns,
    seasonOfVisit,
    recentTravel,
    exposureRisk,
    householdMalariaHistory,
  ]);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Text style={styles.heroIconText}>+</Text>
        </View>
        <Text style={styles.title}>Malaria Clinical Assist</Text>
        <Text style={styles.sub}>
          Offline-first screening with simulated AI prediction
        </Text>
      </View>

      <SectionCard badge="A" title="Administrative Information">
        <FormField
          label="Patient ID (Anonymous Code)"
          value={patientId}
          onChangeText={setPatientId}
          placeholder="Anonymous code"
        />
        <FormField
          label="Health Facility Name"
          value={healthFacilityName}
          onChangeText={setHealthFacilityName}
          placeholder="Facility name"
        />
        <FormField
          label="Date of Visit"
          value={dateOfVisit}
          onChangeText={setDateOfVisit}
          placeholder="YYYY-MM-DD"
        />
      </SectionCard>

      <SectionCard badge="B" title="Patient Demographics">
        <FormField
          label="Age"
          keyboardType="number-pad"
          value={age}
          onChangeText={setAge}
        />
        <SelectField
          label="Gender (Male/Female)"
          value={gender}
          options={[...GENDER]}
          onChange={setGender}
        />
        <FormField
          label="Geographical Zone"
          value={geographicalZone}
          onChangeText={setGeographicalZone}
          placeholder="Zone"
        />
      </SectionCard>

      <SectionCard badge="C" title="Clinical Symptoms (Primary Inputs)">
        <YesNoField label="Fever (Yes/No)" value={fever} onChange={setFever} />
        <YesNoField
          label="Headache (Yes/No)"
          value={headache}
          onChange={setHeadache}
        />
        <YesNoField label="Chills (Yes/No)" value={chills} onChange={setChills} />
        <YesNoField
          label="Vomiting (Yes/No)"
          value={vomiting}
          onChange={setVomiting}
        />
        <YesNoField
          label="Fatigue (Yes/No)"
          value={fatigue}
          onChange={setFatigue}
        />
        <FormField
          label="Other Symptoms (Specify)"
          style={styles.multiline}
          multiline
          value={otherSymptoms}
          onChangeText={setOtherSymptoms}
          placeholder="Specify other symptoms"
        />
      </SectionCard>

      <SectionCard badge="D" title="Clinical Severity Indicators">
        <FormField
          label="Fever Duration (Days)"
          keyboardType="decimal-pad"
          value={feverDurationDays}
          onChangeText={setFeverDurationDays}
          placeholder="Days"
        />
        <YesNoField
          label="Anemia Signs (Yes/No)"
          value={anemiaSigns}
          onChange={setAnemiaSigns}
        />
      </SectionCard>

      <SectionCard badge="E" title="Epidemiological Risk Factors">
        <SelectField
          label="Season of Visit (Dry/Rainy)"
          value={seasonOfVisit}
          options={[...SEASON]}
          onChange={setSeasonOfVisit}
        />
        <YesNoField
          label="Recent Travel (Yes/No)"
          value={recentTravel}
          onChange={setRecentTravel}
        />
        <YesNoField
          label="Exposure Risk (e.g., mosquito-prone area) (Yes/No)"
          value={exposureRisk}
          onChange={setExposureRisk}
        />
        <YesNoField
          label="Household Malaria History (Yes/No)"
          value={householdMalariaHistory}
          onChange={setHouseholdMalariaHistory}
        />
      </SectionCard>

      <AnimatedPressable style={styles.button} onPress={onDiagnose} scaleTo={0.97}>
        <Text style={styles.buttonText}>Run Diagnosis</Text>
      </AnimatedPressable>
    </ScrollView>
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
    paddingTop: theme.spacing.sm,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.md,
    ...shadow.button,
  },
  heroIconText: {
    fontSize: 28,
    fontWeight: '300',
    color: '#fff',
    marginTop: -2,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.text,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  sub: {
    fontSize: 14,
    color: theme.colors.textMuted,
    marginTop: theme.spacing.xs + 2,
    textAlign: 'center',
    lineHeight: 20,
  },
  multiline: {minHeight: 88, textAlignVertical: 'top'},
  button: {
    backgroundColor: theme.colors.primary,
    paddingVertical: 18,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    marginTop: theme.spacing.sm,
    ...shadow.button,
  },
  buttonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});

export default App;
