import ReactNativeBlobUtil from 'react-native-blob-util';
import {getPendingCount} from './pendingRecords';

const DB_FILE_NAME = 'malaria_clinical_assistant.db';

export const OFFLINE_STORAGE_CAP_BYTES = 15 * 1024 * 1024;

export type UsageLevel = 'normal' | 'warning' | 'critical' | 'over';

export type StorageUsageInfo = {
  queueBytes: number;
  capBytes: number;
  usageRatio: number;
  pendingCount: number;
  deviceFreeBytes: number | null;
  deviceTotalBytes: number | null;
  usageLevel: UsageLevel;
  isOverCap: boolean;
};

async function getFileSizeIfExists(path: string): Promise<number> {
  try {
    const exists = await ReactNativeBlobUtil.fs.exists(path);
    if (!exists) {
      return 0;
    }
    const stat = await ReactNativeBlobUtil.fs.stat(path);
    return stat.size ?? 0;
  } catch {
    return 0;
  }
}

async function getQueueBytes(): Promise<number> {
  const documentDir = ReactNativeBlobUtil.fs.dirs.DocumentDir;
  const basePath = `${documentDir}/${DB_FILE_NAME}`;
  const [main, wal, shm] = await Promise.all([
    getFileSizeIfExists(basePath),
    getFileSizeIfExists(`${basePath}-wal`),
    getFileSizeIfExists(`${basePath}-shm`),
  ]);
  return main + wal + shm;
}

async function getDeviceStorage(): Promise<{
  free: number | null;
  total: number | null;
}> {
  try {
    const stat = await ReactNativeBlobUtil.fs.df();

    if (typeof stat.free === 'number' && typeof stat.total === 'number') {
      return {free: stat.free, total: stat.total};
    }

    const internalFree = stat.internal_free
      ? Number.parseInt(String(stat.internal_free), 10)
      : Number.NaN;
    const internalTotal = stat.internal_total
      ? Number.parseInt(String(stat.internal_total), 10)
      : Number.NaN;

    if (Number.isFinite(internalFree) && Number.isFinite(internalTotal)) {
      return {free: internalFree, total: internalTotal};
    }

    return {free: null, total: null};
  } catch {
    return {free: null, total: null};
  }
}

export function getUsageLevel(ratio: number, isOverCap: boolean): UsageLevel {
  if (isOverCap) {
    return 'over';
  }
  if (ratio >= 0.9) {
    return 'critical';
  }
  if (ratio >= 0.7) {
    return 'warning';
  }
  return 'normal';
}

export async function getStorageUsageInfo(): Promise<StorageUsageInfo> {
  const [queueBytes, pendingCount, device] = await Promise.all([
    getQueueBytes(),
    getPendingCount(),
    getDeviceStorage(),
  ]);

  const usageRatio = Math.min(queueBytes / OFFLINE_STORAGE_CAP_BYTES, 1);
  const isOverCap = queueBytes > OFFLINE_STORAGE_CAP_BYTES;

  return {
    queueBytes,
    capBytes: OFFLINE_STORAGE_CAP_BYTES,
    usageRatio,
    pendingCount,
    deviceFreeBytes: device.free,
    deviceTotalBytes: device.total,
    usageLevel: getUsageLevel(usageRatio, isOverCap),
    isOverCap,
  };
}
