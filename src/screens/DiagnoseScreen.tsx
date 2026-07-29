import React, {useCallback, useEffect, useState} from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {PredictResponse, PatientPayload} from '../api';
import {AnimatedPressable} from '../components/AnimatedPressable';
import {AppLogo} from '../components/AppLogo';
import {DateField} from '../components/DateField';
import {FormField} from '../components/FormField';
import {SectionCard} from '../components/SectionCard';
import {SelectField} from '../components/SelectField';
import {YesNoField} from '../components/YesNoField';
import type {User} from '../auth/types';
import {
  HEALTH_FACILITIES,
  HEALTH_FACILITY_OTHER,
} from '../constants/healthFacilities';
import {modelManager} from '../ml/modelManager';
import {DiagnosisProgressScreen} from './DiagnosisProgressScreen';
import {DiagnosisResultScreen} from './DiagnosisResultScreen';
import {savePendingRecord} from '../sync/pendingRecords';
import {shadow, theme} from '../theme';
import {generatePatientId} from '../utils/generatePatientId';

const GENDER = ['Male', 'Female'] as const;
const SEASON = ['Dry', 'Rainy'] as const;

type DiagnosisScreen = 'form' | 'progress' | 'result';

type Props = {
  user: User | null;
  onRecordSaved: () => void;
  onSubScreenChange: (overlay: boolean) => void;
};

export function DiagnoseScreen({user, onRecordSaved, onSubScreenChange}: Props) {
  const [screen, setScreen] = useState<DiagnosisScreen>('form');
  const [pendingBody, setPendingBody] = useState<PatientPayload | null>(null);
  const [result, setResult] = useState<PredictResponse | null>(null);
  const [modelVersion, setModelVersion] = useState<string | null>(null);

  useEffect(() => {
    onSubScreenChange(screen !== 'form');
  }, [screen, onSubScreenChange]);

  useEffect(() => {
    modelManager.initialize().then(() => {
      setModelVersion(modelManager.getActiveModelVersion());
      return modelManager.checkForUpdates();
    }).then(() => {
      setModelVersion(modelManager.getActiveModelVersion());
    });
  }, []);

  const handleProgressComplete = useCallback(
    async (out: PredictResponse, body: PatientPayload) => {
      try {
        await savePendingRecord(body, out);
        onRecordSaved();
      } catch {
        Alert.alert(
          'Save failed',
          'Diagnosis completed but could not be queued for sync.',
        );
      }
      setResult(out);
      setScreen('result');
    },
    [onRecordSaved],
  );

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
        onComplete={out => handleProgressComplete(out, pendingBody)}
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
        modelVersion={modelVersion}
        user={user}
        onRunDiagnosis={body => {
          setPendingBody(body);
          setScreen('progress');
        }}
      />
    </KeyboardAvoidingView>
  );
}

function MalariaForm({
  modelVersion,
  user,
  onRunDiagnosis,
}: {
  modelVersion: string | null;
  user: User | null;
  onRunDiagnosis: (body: PatientPayload) => void;
}) {
  const [patientId, setPatientId] = useState('');
  const [patientIdReady, setPatientIdReady] = useState(false);
  const [healthFacilityChoice, setHealthFacilityChoice] = useState<string>(
    HEALTH_FACILITIES[0],
  );
  const [otherHealthFacilityName, setOtherHealthFacilityName] = useState('');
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

  useEffect(() => {
    let cancelled = false;
    setPatientIdReady(false);

    generatePatientId().then(id => {
      if (!cancelled) {
        setPatientId(id);
        setPatientIdReady(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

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

    const healthFacilityName =
      healthFacilityChoice === HEALTH_FACILITY_OTHER
        ? otherHealthFacilityName.trim()
        : healthFacilityChoice;

    if (
      healthFacilityChoice === HEALTH_FACILITY_OTHER &&
      healthFacilityName === ''
    ) {
      Alert.alert(
        'Health facility name required',
        'Enter the health facility name.',
      );
      return;
    }

    if (!patientIdReady || patientId.trim() === '') {
      Alert.alert('Patient ID', 'Still generating patient ID. Please wait.');
      return;
    }

    onRunDiagnosis({
      patient_id: patientId.trim(),
      health_facility_name: healthFacilityName,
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
    patientIdReady,
    healthFacilityChoice,
    otherHealthFacilityName,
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
        <AppLogo width={96} />
        <Text style={styles.title}>Malaria Clinical Assistant</Text>
        <Text style={styles.sub}>
          On-device AI screening — works fully offline
        </Text>
        {user ? (
          <Text style={styles.userGreeting}>
            Signed in as {user.first_name} {user.last_name}
          </Text>
        ) : null}
        {modelVersion ? (
          <View style={styles.modelBadge}>
            <Text style={styles.modelVersion}>Model v{modelVersion}</Text>
          </View>
        ) : null}
      </View>

      <SectionCard badge="A" title="Administrative Information">
        <FormField
          label="Patient ID (Auto-generated)"
          value={patientIdReady ? patientId : 'Generating…'}
          editable={false}
          placeholder="Generating patient ID…"
        />
        <View style={styles.adminRow}>
          <View style={styles.adminFacility}>
            <SelectField
              label="Health Facility Name"
              value={healthFacilityChoice}
              options={[...HEALTH_FACILITIES, HEALTH_FACILITY_OTHER]}
              onChange={setHealthFacilityChoice}
            />
          </View>
          <View style={styles.adminDate}>
            <DateField
              label="Date of Visit"
              value={dateOfVisit}
              onChange={setDateOfVisit}
              maximumDate={new Date()}
              minimumDate={new Date(new Date().getFullYear() - 10, 0, 1)}
            />
          </View>
        </View>
        {healthFacilityChoice === HEALTH_FACILITY_OTHER ? (
          <FormField
            label="Health Facility Name"
            value={otherHealthFacilityName}
            onChangeText={setOtherHealthFacilityName}
            placeholder="Enter health facility name"
          />
        ) : null}
      </SectionCard>

      <SectionCard badge="B" title="Patient Demographics">
        <View style={styles.demographicsRow}>
          <View style={styles.demographicsAge}>
            <FormField
              label="Age"
              keyboardType="number-pad"
              value={age}
              onChangeText={text => setAge(text.replace(/[^\d]/g, ''))}
              maxLength={3}
            />
          </View>
          <View style={styles.demographicsGender}>
            <SelectField
              label="Gender"
              value={gender}
              options={[...GENDER]}
              onChange={setGender}
            />
          </View>
          <View style={styles.demographicsZone}>
            <FormField
              label="Geographical Zone"
              value={geographicalZone}
              onChangeText={setGeographicalZone}
              placeholder="Zone"
            />
          </View>
        </View>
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
          keyboardType="number-pad"
          value={feverDurationDays}
          onChangeText={text =>
            setFeverDurationDays(text.replace(/[^\d]/g, ''))
          }
          placeholder="Days"
          maxLength={2}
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
  userGreeting: {
    marginTop: theme.spacing.sm,
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.primaryDark,
    textAlign: 'center',
  },
  modelBadge: {
    marginTop: theme.spacing.sm,
    backgroundColor: theme.colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
  },
  modelVersion: {
    fontSize: 12,
    fontWeight: '700',
    color: theme.colors.primaryDark,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  demographicsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    alignItems: 'flex-start',
  },
  adminRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    alignItems: 'flex-start',
  },
  adminFacility: {
    flex: 1.4,
  },
  adminDate: {
    flex: 1,
  },
  demographicsAge: {
    flex: 0.7,
  },
  demographicsGender: {
    flex: 1,
  },
  demographicsZone: {
    flex: 1.3,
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
