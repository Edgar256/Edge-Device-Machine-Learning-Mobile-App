import React, {useCallback, useEffect, useState} from 'react';
import {Alert, ScrollView, StyleSheet, Text, View} from 'react-native';
import {LogOut} from 'lucide-react-native';
import {AnimatedPressable} from '../components/AnimatedPressable';
import type {User} from '../auth/types';
import {modelManager} from '../ml/modelManager';
import {
  getPendingCount,
  getTotalDiagnoses,
} from '../sync/pendingRecords';
import {shadow, theme} from '../theme';

type Props = {
  user: User | null;
  refreshKey: number;
  onLogout: () => void;
};

export function ProfileScreen({user, refreshKey, onLogout}: Props) {
  const [totalDiagnoses, setTotalDiagnoses] = useState(0);
  const [pendingSync, setPendingSync] = useState(0);
  const [modelVersion, setModelVersion] = useState('—');

  const loadStats = useCallback(async () => {
    const [total, pending] = await Promise.all([
      getTotalDiagnoses(),
      getPendingCount(),
    ]);
    setTotalDiagnoses(total);
    setPendingSync(pending);
    try {
      await modelManager.initialize();
      setModelVersion(`v${modelManager.getActiveModelVersion()}`);
    } catch {
      setModelVersion('—');
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats, refreshKey]);

  const fullName = user
    ? `${user.first_name} ${user.last_name}`
    : 'Clinician';
  const jobTitle = user?.job_title ?? '—';
  const email = user?.email ?? '—';
  const facility = user?.health_facility_name ?? '—';

  const handleLogoutPress = useCallback(() => {
    Alert.alert('Log out', 'Sign out of this device?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Log out', style: 'destructive', onPress: onLogout},
    ]);
  }, [onLogout]);

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}>
      <View style={styles.headerCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {user ? user.first_name.charAt(0) : '?'}
          </Text>
        </View>
        <View style={styles.headerText}>
          <Text style={styles.name}>{fullName}</Text>
          <Text style={styles.jobTitle}>{jobTitle}</Text>
          <View style={styles.verifiedBadge}>
            <Text style={styles.verifiedText}>Verified Clinician</Text>
          </View>
        </View>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, styles.statTeal]}>{totalDiagnoses}</Text>
          <Text style={styles.statLabel}>Total Diagnoses</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, styles.statOrange]}>{pendingSync}</Text>
          <Text style={styles.statLabel}>Pending Sync</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={[styles.statValue, styles.statNavy]}>{modelVersion}</Text>
          <Text style={styles.statLabel}>Model</Text>
        </View>
      </View>

      <View style={styles.detailsCard}>
        <View style={styles.detailsHeader}>
          <Text style={styles.detailsTitle}>Profile Details</Text>
        </View>
        <DetailRow label="Email" value={email} />
        <DetailRow label="Facility" value={facility} />
        <DetailRow label="Phone" value={user?.phone ?? '—'} />
      </View>

      <AnimatedPressable
        style={styles.logoutButton}
        onPress={handleLogoutPress}
        scaleTo={0.98}>
        <LogOut size={18} color={theme.colors.danger} strokeWidth={2} />
        <Text style={styles.logoutText}>Log out</Text>
      </AnimatedPressable>

      <Text style={styles.footerNote}>
        Profile data is stored locally on this device.
      </Text>
    </ScrollView>
  );
}

function DetailRow({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label.toUpperCase()}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {flex: 1},
  scrollContent: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    backgroundColor: theme.colors.primary,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
    ...shadow.card,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: theme.radius.md,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#fff',
  },
  headerText: {
    flex: 1,
  },
  name: {
    fontSize: 22,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: -0.3,
  },
  jobTitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.9)',
    marginTop: 2,
  },
  verifiedBadge: {
    alignSelf: 'flex-start',
    marginTop: theme.spacing.sm,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  verifiedText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.3,
  },
  statsRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    marginBottom: theme.spacing.md,
  },
  statCard: {
    flex: 1,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    padding: theme.spacing.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...shadow.card,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  statTeal: {color: theme.colors.primary},
  statOrange: {color: '#F97316'},
  statNavy: {color: theme.colors.text, fontSize: 16},
  statLabel: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  detailsCard: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...shadow.card,
  },
  detailsHeader: {
    marginBottom: theme.spacing.sm,
  },
  detailsTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.text,
  },
  detailRow: {
    paddingVertical: theme.spacing.sm + 2,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  detailLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textMuted,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.text,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing.sm,
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.md,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: theme.colors.danger,
    ...shadow.card,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.danger,
  },
  footerNote: {
    marginTop: theme.spacing.md,
    textAlign: 'center',
    fontSize: 12,
    color: theme.colors.textMuted,
    lineHeight: 18,
  },
});
