import React from 'react';
import {StyleSheet, Text, View, type DimensionValue} from 'react-native';
import type {UsageLevel} from '../sync/storageUsage';
import {PENDING_COUNT_WARNING_THRESHOLD} from '../sync/syncConstants';
import {formatBytes} from '../utils/format';
import {theme} from '../theme';

const LOW_DEVICE_STORAGE_BYTES = 500 * 1024 * 1024;

type Props = {
  usedBytes: number;
  capBytes: number;
  ratio: number;
  pendingCount: number;
  deviceFreeBytes: number | null;
  usageLevel: UsageLevel;
  isOverCap: boolean;
  pendingWarningThreshold?: number;
};

function getFillColor(level: UsageLevel): string {
  switch (level) {
    case 'over':
    case 'critical':
      return theme.colors.danger;
    case 'warning':
      return '#F59E0B';
    default:
      return theme.colors.primary;
  }
}

export function StorageUsageBar({
  usedBytes,
  capBytes,
  ratio,
  pendingCount,
  deviceFreeBytes,
  usageLevel,
  isOverCap,
  pendingWarningThreshold = PENDING_COUNT_WARNING_THRESHOLD,
}: Props) {
  const fillColor = getFillColor(usageLevel);
  const fillWidth =
    `${Math.max(ratio * 100, isOverCap ? 100 : 0)}%` as DimensionValue;
  const recordLabel = `${pendingCount} pending record${pendingCount === 1 ? '' : 's'}`;
  const deviceLabel =
    deviceFreeBytes != null
      ? `${formatBytes(deviceFreeBytes)} free on device`
      : null;
  const subtext = deviceLabel ? `${recordLabel} · ${deviceLabel}` : recordLabel;

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Storage usage</Text>
        <Text style={styles.amount}>
          {usedBytes === 0 ? '0 B' : formatBytes(usedBytes)} /{' '}
          {formatBytes(capBytes)}
        </Text>
      </View>

      <View style={styles.track}>
        <View
          style={[
            styles.fill,
            {
              width: fillWidth,
              backgroundColor: fillColor,
              minWidth: usedBytes > 0 ? 4 : 0,
            },
          ]}
        />
      </View>

      <Text style={styles.subtext}>{subtext}</Text>

      {isOverCap ? (
        <Text style={styles.warningText}>
          Over recommended limit — sync soon
        </Text>
      ) : null}

      {pendingCount >= pendingWarningThreshold ? (
        <Text style={styles.warningText}>
          Large offline queue ({pendingCount.toLocaleString()} records) — sync
          soon to avoid delays
        </Text>
      ) : null}

      {deviceFreeBytes != null && deviceFreeBytes < LOW_DEVICE_STORAGE_BYTES ? (
        <Text style={styles.warningText}>Low device storage</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingBottom: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.colors.text,
  },
  amount: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.textMuted,
  },
  track: {
    height: 8,
    borderRadius: 999,
    backgroundColor: theme.colors.bg,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  subtext: {
    marginTop: theme.spacing.sm,
    fontSize: 12,
    color: theme.colors.textMuted,
    lineHeight: 18,
  },
  warningText: {
    marginTop: theme.spacing.xs,
    fontSize: 12,
    fontWeight: '600',
    color: theme.colors.danger,
  },
});
