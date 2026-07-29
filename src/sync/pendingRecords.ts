import type {PatientPayload, PredictResponse} from '../api';
import {getMeta, initDatabase, setMeta} from '../db/database';
import {SYNC_BATCH_SIZE} from './syncConstants';

export type PendingRecord = {
  id: string;
  createdAt: string;
  body: PatientPayload;
  result: PredictResponse;
  latitude?: number;
  longitude?: number;
};

type PendingRecordRow = {
  id: string;
  created_at: string;
  body_json: string;
  result_json: string;
  latitude: number | null;
  longitude: number | null;
};

function createRecordId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function rowToRecord(row: PendingRecordRow): PendingRecord {
  const record: PendingRecord = {
    id: row.id,
    createdAt: row.created_at,
    body: JSON.parse(row.body_json) as PatientPayload,
    result: JSON.parse(row.result_json) as PredictResponse,
  };

  if (row.latitude != null) {
    record.latitude = row.latitude;
  }
  if (row.longitude != null) {
    record.longitude = row.longitude;
  }

  return record;
}

export function parseCoordsFromPatientId(
  patientId: string,
): {latitude?: number; longitude?: number} {
  const match = patientId.match(/_(-?\d+\.\d+),(-?\d+\.\d+)$/);
  if (!match) {
    return {};
  }
  return {
    latitude: parseFloat(match[1]),
    longitude: parseFloat(match[2]),
  };
}

export async function getPendingRecordsPage(
  limit: number = SYNC_BATCH_SIZE,
  offset: number = 0,
): Promise<PendingRecord[]> {
  const db = await initDatabase();
  const result = await db.executeAsync(
    `SELECT id, created_at, body_json, result_json, latitude, longitude
     FROM pending_records
     ORDER BY created_at ASC
     LIMIT ? OFFSET ?`,
    [limit, offset],
  );

  if (!result.rows) {
    return [];
  }

  const records: PendingRecord[] = [];
  for (let i = 0; i < result.rows.length; i++) {
    records.push(rowToRecord(result.rows.item(i) as PendingRecordRow));
  }
  return records;
}

/** @deprecated Prefer getPendingRecordsPage for large queues. */
export async function getPendingRecords(): Promise<PendingRecord[]> {
  return getPendingRecordsPage(100_000, 0);
}

export async function getPendingCount(): Promise<number> {
  const db = await initDatabase();
  const result = await db.executeAsync(
    'SELECT COUNT(*) AS count FROM pending_records',
  );

  if (!result.rows || result.rows.length === 0) {
    return 0;
  }

  return Number(result.rows.item(0).count) || 0;
}

export async function getSyncedCount(): Promise<number> {
  const db = await initDatabase();
  const result = await db.executeAsync(
    'SELECT COUNT(*) AS count FROM synced_records',
  );

  if (!result.rows || result.rows.length === 0) {
    return 0;
  }

  return Number(result.rows.item(0).count) || 0;
}

export async function getTotalDiagnoses(): Promise<number> {
  const raw = await getMeta('total_diagnoses');
  if (!raw) {
    return 0;
  }
  const count = Number(raw);
  return Number.isFinite(count) ? count : 0;
}

export async function savePendingRecord(
  body: PatientPayload,
  result: PredictResponse,
): Promise<PendingRecord> {
  const coords = parseCoordsFromPatientId(body.patient_id);
  const record: PendingRecord = {
    id: createRecordId(),
    createdAt: new Date().toISOString(),
    body,
    result,
    ...coords,
  };

  const db = await initDatabase();
  await db.executeAsync(
    `INSERT INTO pending_records
     (id, created_at, body_json, result_json, latitude, longitude)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      record.id,
      record.createdAt,
      JSON.stringify(record.body),
      JSON.stringify(record.result),
      record.latitude ?? null,
      record.longitude ?? null,
    ],
  );

  const total = await getTotalDiagnoses();
  await setMeta('total_diagnoses', String(total + 1));

  return record;
}

export async function archiveSyncedRecords(
  records: PendingRecord[],
  syncedAt: string,
): Promise<void> {
  if (records.length === 0) {
    return;
  }

  const db = await initDatabase();
  await db.transaction(async tx => {
    for (const record of records) {
      await tx.executeAsync(
        `INSERT OR REPLACE INTO synced_records
         (id, created_at, body_json, result_json, latitude, longitude, synced_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          record.id,
          record.createdAt,
          JSON.stringify(record.body),
          JSON.stringify(record.result),
          record.latitude ?? null,
          record.longitude ?? null,
          syncedAt,
        ],
      );
      await tx.executeAsync('DELETE FROM pending_records WHERE id = ?', [
        record.id,
      ]);
    }
  });
}

/** @deprecated Use archiveSyncedRecords to retain local history. */
export async function removePendingRecords(ids: string[]): Promise<void> {
  if (ids.length === 0) {
    return;
  }

  const db = await initDatabase();
  const placeholders = ids.map(() => '?').join(', ');
  await db.executeAsync(
    `DELETE FROM pending_records WHERE id IN (${placeholders})`,
    ids,
  );
}

export async function getLastDataSyncAt(): Promise<string | null> {
  return getMeta('last_data_sync');
}

export async function setLastDataSyncAt(iso: string): Promise<void> {
  await setMeta('last_data_sync', iso);
}
