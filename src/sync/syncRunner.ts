import type {PendingRecord} from './pendingRecords';
import {
  archiveSyncedRecords,
  getPendingCount,
  getPendingRecordsPage,
  setLastDataSyncAt,
} from './pendingRecords';
import {createPatient} from './patientApi';
import {mapRecordToPatientCreate} from './recordMapper';
import {SYNC_BATCH_SIZE, SYNC_PARALLEL_LIMIT} from './syncConstants';

export type SyncProgress = {
  processed: number;
  total: number;
  submitted: number;
  failed: number;
  batchNumber: number;
};

export type SyncFailure = {
  id: string;
  error: string;
};

export type PaginatedSyncResult = {
  submittedCount: number;
  failedCount: number;
  failures: SyncFailure[];
};

type BatchItem = {
  id: string;
  record: PendingRecord;
};

async function submitBatchParallel(
  token: string,
  items: BatchItem[],
): Promise<{submitted: PendingRecord[]; failed: SyncFailure[]}> {
  const submitted: PendingRecord[] = [];
  const failed: SyncFailure[] = [];

  for (let i = 0; i < items.length; i += SYNC_PARALLEL_LIMIT) {
    const chunk = items.slice(i, i + SYNC_PARALLEL_LIMIT);
    const results = await Promise.all(
      chunk.map(async item => {
        try {
          await createPatient(token, mapRecordToPatientCreate(item.record));
          return {ok: true as const, record: item.record};
        } catch (error) {
          return {
            ok: false as const,
            id: item.id,
            error: error instanceof Error ? error.message : String(error),
          };
        }
      }),
    );

    for (const result of results) {
      if (result.ok) {
        submitted.push(result.record);
      } else {
        failed.push({id: result.id, error: result.error});
      }
    }
  }

  return {submitted, failed};
}

export async function runPaginatedSync(
  token: string,
  onProgress?: (progress: SyncProgress) => void,
): Promise<PaginatedSyncResult> {
  const total = await getPendingCount();
  if (total === 0) {
    return {submittedCount: 0, failedCount: 0, failures: []};
  }

  let submittedCount = 0;
  let failedCount = 0;
  let processed = 0;
  let batchNumber = 0;
  const failures: SyncFailure[] = [];

  while (true) {
    const page = await getPendingRecordsPage(SYNC_BATCH_SIZE, 0);
    if (page.length === 0) {
      break;
    }

    batchNumber += 1;
    const items: BatchItem[] = page.map(record => ({id: record.id, record}));
    const {submitted, failed} = await submitBatchParallel(token, items);

    if (submitted.length > 0) {
      await archiveSyncedRecords(submitted, new Date().toISOString());
      submittedCount += submitted.length;
    }

    if (failed.length > 0) {
      failedCount += failed.length;
      failures.push(...failed);
    }

    processed += page.length;
    onProgress?.({
      processed: Math.min(processed, total),
      total,
      submitted: submittedCount,
      failed: failedCount,
      batchNumber,
    });

    if (submitted.length === 0 && failed.length > 0) {
      break;
    }
  }

  if (submittedCount > 0) {
    await setLastDataSyncAt(new Date().toISOString());
  }

  return {submittedCount, failedCount, failures};
}
