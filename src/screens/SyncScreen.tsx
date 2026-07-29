import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {Cloud} from 'lucide-react-native';
import {AnimatedPressable} from '../components/AnimatedPressable';
import {StorageUsageBar} from '../components/StorageUsageBar';
import {loadAuthSession} from '../auth/authStorage';
import {modelManager, type ModelUpdateInfo} from '../ml/modelManager';
import {
  checkServerStatus,
  type ServerStatus,
} from '../sync/patientApi';
import {
  getLastDataSyncAt,
  getPendingCount,
} from '../sync/pendingRecords';
import {runPaginatedSync, type SyncProgress} from '../sync/syncRunner';
import {PENDING_COUNT_WARNING_THRESHOLD} from '../sync/syncConstants';
import {
  getStorageUsageInfo,
  type StorageUsageInfo,
} from '../sync/storageUsage';
import {formatBytes, formatReleaseDate, formatRelativeTime} from '../utils/format';
import {shadow, theme} from '../theme';

type SyncStatus = 'idle' | 'busy' | 'success' | 'error';

type Props = {
  refreshKey: number;
  onRecordsSynced: () => void;
};

export function SyncScreen({refreshKey, onRecordsSynced}: Props) {
  const [modelInfo, setModelInfo] = useState<ModelUpdateInfo | null>(null);
  const [modelStatus, setModelStatus] = useState<SyncStatus>('idle');
  const [modelMessage, setModelMessage] = useState<string | null>(null);

  const [pendingCount, setPendingCount] = useState(0);
  const [serverStatus, setServerStatus] = useState<ServerStatus>('unknown');
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [dataStatus, setDataStatus] = useState<SyncStatus>('idle');
  const [dataMessage, setDataMessage] = useState<string | null>(null);
  const [storageUsage, setStorageUsage] = useState<StorageUsageInfo | null>(
    null,
  );
  const [syncProgress, setSyncProgress] = useState<SyncProgress | null>(null);

  const loadState = useCallback(async () => {
    const [info, pending, syncAt, server, usage] = await Promise.all([
      modelManager.getModelUpdateInfo(),
      getPendingCount(),
      getLastDataSyncAt(),
      checkServerStatus(),
      getStorageUsageInfo(),
    ]);
    setModelInfo(info);
    setPendingCount(pending);
    setLastSync(syncAt);
    setServerStatus(server);
    setStorageUsage(usage);
  }, []);

  useEffect(() => {
    void loadState();
  }, [loadState, refreshKey]);

  const handleModelSync = useCallback(async () => {
    setModelStatus('busy');
    setModelMessage(null);
    try {
      const result = await modelManager.syncLatestModel();
      setModelMessage(result.message);
      setModelStatus('success');
      const info = await modelManager.getModelUpdateInfo();
      setModelInfo(info);
    } catch (error) {
      setModelStatus('error');
      setModelMessage(error instanceof Error ? error.message : String(error));
    }
  }, []);

  const handleDataSync = useCallback(async () => {
    const session = await loadAuthSession();
    if (!session) {
      Alert.alert('Not signed in', 'Sign in to submit records to the server.');
      return;
    }

    const initialCount = await getPendingCount();
    if (initialCount === 0) {
      return;
    }

    setDataStatus('busy');
    setDataMessage(null);
    setSyncProgress({
      processed: 0,
      total: initialCount,
      submitted: 0,
      failed: 0,
      batchNumber: 0,
    });

    try {
      const {submittedCount, failedCount, failures} = await runPaginatedSync(
        session.accessToken,
        progress => {
          setSyncProgress(progress);
        },
      );

      if (submittedCount > 0) {
        onRecordsSynced();
        setLastSync(await getLastDataSyncAt());
      }

      const [pending, server, usage] = await Promise.all([
        getPendingCount(),
        checkServerStatus(),
        getStorageUsageInfo(),
      ]);
      setPendingCount(pending);
      setServerStatus(server);
      setStorageUsage(usage);
      setSyncProgress(null);

      if (failedCount === 0) {
        setDataStatus('success');
        setDataMessage(`Submitted ${submittedCount} record(s).`);
      } else if (submittedCount > 0) {
        setDataStatus('error');
        setDataMessage(
          `Submitted ${submittedCount}; ${failedCount} failed. ${pending} still pending.`,
        );
      } else {
        setDataStatus('error');
        setDataMessage(failures[0]?.error ?? 'Sync failed.');
      }
    } catch (error) {
      setSyncProgress(null);
      setDataStatus('error');
      setDataMessage(error instanceof Error ? error.message : String(error));
    }
  }, [onRecordsSynced]);

  const modelStatusLabel =
    modelStatus === 'busy'
      ? 'Syncing'
      : modelStatus === 'error'
        ? 'Error'
        : modelStatus === 'success'
          ? 'Done'
          : 'Idle';

  const dataStatusLabel =
    dataStatus === 'busy'
      ? 'Syncing'
      : dataStatus === 'error'
        ? 'Error'
        : dataStatus === 'success'
          ? 'Done'
          : 'Idle';

  const installedVersion = modelInfo?.installedVersion ?? '—';
  const latestVersion = modelInfo?.latestVersion ?? installedVersion;
  const updateAvailable = modelInfo?.updateAvailable ?? false;

  return (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}>
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Cloud size={28} color="#fff" strokeWidth={2} />
        </View>
        <Text style={styles.heroTitle}>Sync Center</Text>
        <Text style={styles.heroSub}>
          Update model and submit records to server
        </Text>
      </View>

      <SyncCard
        iconBg={theme.colors.primaryLight}
        iconLabel="ML"
        iconColor={theme.colors.primaryDark}
        title="Sync Model"
        subtitle="Get the latest on-device model"
        status={modelStatusLabel}
        rows={[
          {label: 'Installed Version', value: `v${installedVersion}`},
          {label: 'Latest Version', value: `v${latestVersion}`},
          {label: 'Size', value: formatBytes(modelInfo?.sizeBytes)},
          {
            label: 'Released',
            value: formatReleaseDate(modelInfo?.releaseDate),
          },
        ]}
        buttonLabel={
          updateAvailable
            ? `Download v${latestVersion}`
            : `Up to date (v${installedVersion})`
        }
        buttonDisabled={!updateAvailable || modelStatus === 'busy'}
        loading={modelStatus === 'busy'}
        onPress={handleModelSync}
        message={modelMessage}
      />

      <SyncCard
        iconBg="#FFEDD5"
        iconLabel="↑"
        iconColor="#EA580C"
        title="Sync Data"
        subtitle="Submit records to server"
        status={dataStatusLabel}
        headerExtra={
          storageUsage ? (
            <StorageUsageBar
              usedBytes={storageUsage.queueBytes}
              capBytes={storageUsage.capBytes}
              ratio={storageUsage.usageRatio}
              pendingCount={storageUsage.pendingCount}
              deviceFreeBytes={storageUsage.deviceFreeBytes}
              usageLevel={storageUsage.usageLevel}
              isOverCap={storageUsage.isOverCap}
            />
          ) : null
        }
        rows={[
          {label: 'Pending Records', value: String(pendingCount)},
          ...(pendingCount >= PENDING_COUNT_WARNING_THRESHOLD
            ? [
                {
                  label: 'Queue status',
                  value: 'High — sync recommended',
                },
              ]
            : []),
          {
            label: 'Server Status',
            value:
              serverStatus === 'connected'
                ? 'Connected'
                : serverStatus === 'offline'
                  ? 'Offline'
                  : 'Unknown',
          },
          {label: 'Last Sync', value: formatRelativeTime(lastSync)},
        ]}
        buttonLabel={`Submit ${pendingCount} Record${pendingCount === 1 ? '' : 's'}`}
        buttonDisabled={pendingCount === 0 || dataStatus === 'busy'}
        loading={dataStatus === 'busy'}
        onPress={handleDataSync}
        message={
          syncProgress
            ? `Syncing batch ${syncProgress.batchNumber}… ${syncProgress.submitted} of ${syncProgress.total} submitted`
            : dataMessage
        }
        mutedButton={pendingCount === 0}
      />

      <Text style={styles.footerNote}>
        Records are queued locally and submitted when you sync.
      </Text>
    </ScrollView>
  );
}

function SyncCard({
  iconBg,
  iconLabel,
  iconColor,
  title,
  subtitle,
  status,
  headerExtra,
  rows,
  buttonLabel,
  buttonDisabled,
  loading,
  onPress,
  message,
  mutedButton,
}: {
  iconBg: string;
  iconLabel: string;
  iconColor: string;
  title: string;
  subtitle: string;
  status: string;
  headerExtra?: React.ReactNode;
  rows: {label: string; value: string}[];
  buttonLabel: string;
  buttonDisabled: boolean;
  loading: boolean;
  onPress: () => void;
  message: string | null;
  mutedButton?: boolean;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <View style={[styles.cardIcon, {backgroundColor: iconBg}]}>
            <Text style={[styles.cardIconText, {color: iconColor}]}>
              {iconLabel}
            </Text>
          </View>
          <View style={styles.cardHeaderText}>
            <Text style={styles.cardTitle}>{title}</Text>
            <Text style={styles.cardSubtitle}>{subtitle}</Text>
          </View>
        </View>
        <View style={styles.statusBadge}>
          <Text style={styles.statusBadgeText}>{status}</Text>
        </View>
      </View>

      {headerExtra}

      {rows.map(row => (
        <View key={row.label} style={styles.infoRow}>
          <Text style={styles.infoLabel}>{row.label}</Text>
          <Text style={styles.infoValue}>{row.value}</Text>
        </View>
      ))}

      {message ? <Text style={styles.cardMessage}>{message}</Text> : null}

      <AnimatedPressable
        style={[
          styles.actionButton,
          mutedButton && styles.actionButtonMuted,
          buttonDisabled && styles.actionButtonDisabled,
        ]}
        onPress={onPress}
        disabled={buttonDisabled}
        scaleTo={0.98}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text
            style={[
              styles.actionButtonText,
              mutedButton && styles.actionButtonTextMuted,
            ]}>
            {buttonLabel}
          </Text>
        )}
      </AnimatedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: {flex: 1},
  scrollContent: {
    padding: theme.spacing.md,
    paddingBottom: theme.spacing.xl,
  },
  hero: {
    alignItems: 'center',
    marginBottom: theme.spacing.lg,
    paddingTop: theme.spacing.sm,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing.sm,
  },
  heroTitle: {
    fontSize: 26,
    fontWeight: '800',
    color: theme.colors.text,
    letterSpacing: -0.4,
  },
  heroSub: {
    marginTop: theme.spacing.xs,
    fontSize: 14,
    color: theme.colors.textMuted,
    textAlign: 'center',
  },
  card: {
    backgroundColor: theme.colors.card,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    marginBottom: theme.spacing.md,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...shadow.card,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: theme.spacing.md,
    gap: theme.spacing.sm,
  },
  cardHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
  },
  cardIcon: {
    width: 40,
    height: 40,
    borderRadius: theme.radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIconText: {
    fontSize: 16,
    fontWeight: '800',
  },
  cardHeaderText: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.colors.text,
  },
  cardSubtitle: {
    fontSize: 13,
    color: theme.colors.textMuted,
    marginTop: 2,
  },
  statusBadge: {
    backgroundColor: theme.colors.bg,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: theme.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  infoLabel: {
    fontSize: 13,
    color: theme.colors.textMuted,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
  },
  cardMessage: {
    marginTop: theme.spacing.sm,
    fontSize: 13,
    color: theme.colors.textSecondary,
    lineHeight: 18,
  },
  actionButton: {
    marginTop: theme.spacing.md,
    backgroundColor: theme.colors.primary,
    paddingVertical: 16,
    borderRadius: theme.radius.md,
    alignItems: 'center',
    ...shadow.button,
  },
  actionButtonMuted: {
    backgroundColor: theme.colors.border,
    shadowOpacity: 0,
    elevation: 0,
  },
  actionButtonDisabled: {
    opacity: 0.85,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  actionButtonTextMuted: {
    color: theme.colors.textMuted,
  },
  footerNote: {
    textAlign: 'center',
    fontSize: 12,
    color: theme.colors.textMuted,
    lineHeight: 18,
    marginTop: theme.spacing.xs,
  },
});
