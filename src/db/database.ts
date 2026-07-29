import AsyncStorage from '@react-native-async-storage/async-storage';
import {open, type QuickSQLiteConnection} from 'react-native-quick-sqlite';

const DB_NAME = 'malaria_clinical_assistant.db';
const STORAGE_VERSION = 3;

const LEGACY_RECORDS_KEY = '@malaria/pending_records';
const LEGACY_TOTAL_KEY = '@malaria/total_diagnoses';
const LEGACY_SYNC_KEY = '@malaria/last_data_sync';

let db: QuickSQLiteConnection | null = null;
let initPromise: Promise<QuickSQLiteConnection> | null = null;

async function runMigrations(connection: QuickSQLiteConnection): Promise<void> {
  await connection.executeAsync(`
    CREATE TABLE IF NOT EXISTS pending_records (
      id TEXT PRIMARY KEY NOT NULL,
      created_at TEXT NOT NULL,
      body_json TEXT NOT NULL,
      result_json TEXT NOT NULL,
      latitude REAL,
      longitude REAL
    );
  `);
  await connection.executeAsync(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);
  await connection.executeAsync(`
    CREATE TABLE IF NOT EXISTS synced_records (
      id TEXT PRIMARY KEY NOT NULL,
      created_at TEXT NOT NULL,
      body_json TEXT NOT NULL,
      result_json TEXT NOT NULL,
      latitude REAL,
      longitude REAL,
      synced_at TEXT NOT NULL
    );
  `);

  const versionResult = await connection.executeAsync(
    'SELECT value FROM app_meta WHERE key = ?',
    ['storage_version'],
  );
  const version =
    versionResult.rows && versionResult.rows.length > 0
      ? String(versionResult.rows.item(0).value)
      : null;

  if (version !== String(STORAGE_VERSION)) {
    await migrateFromAsyncStorage(connection);
    await connection.executeAsync(
      'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)',
      ['storage_version', String(STORAGE_VERSION)],
    );
  }
}

async function migrateFromAsyncStorage(
  connection: QuickSQLiteConnection,
): Promise<void> {
  const rawRecords = await AsyncStorage.getItem(LEGACY_RECORDS_KEY);
  if (rawRecords) {
    try {
      const records = JSON.parse(rawRecords) as Array<{
        id: string;
        createdAt: string;
        body: unknown;
        result: unknown;
        latitude?: number;
        longitude?: number;
      }>;

      for (const record of records) {
        await connection.executeAsync(
          `INSERT OR IGNORE INTO pending_records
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
      }
      await AsyncStorage.removeItem(LEGACY_RECORDS_KEY);
    } catch {
      // Keep legacy AsyncStorage data if migration fails.
    }
  }

  const total = await AsyncStorage.getItem(LEGACY_TOTAL_KEY);
  if (total) {
    await connection.executeAsync(
      'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)',
      ['total_diagnoses', total],
    );
    await AsyncStorage.removeItem(LEGACY_TOTAL_KEY);
  }

  const lastSync = await AsyncStorage.getItem(LEGACY_SYNC_KEY);
  if (lastSync) {
    await connection.executeAsync(
      'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)',
      ['last_data_sync', lastSync],
    );
    await AsyncStorage.removeItem(LEGACY_SYNC_KEY);
  }
}

export async function initDatabase(): Promise<QuickSQLiteConnection> {
  if (db) {
    return db;
  }

  if (!initPromise) {
    initPromise = (async () => {
      const connection = open({name: DB_NAME});
      await runMigrations(connection);
      db = connection;
      return connection;
    })();
  }

  return initPromise;
}

export async function getMeta(key: string): Promise<string | null> {
  const connection = await initDatabase();
  const result = await connection.executeAsync(
    'SELECT value FROM app_meta WHERE key = ?',
    [key],
  );

  if (!result.rows || result.rows.length === 0) {
    return null;
  }

  return String(result.rows.item(0).value);
}

export async function setMeta(key: string, value: string): Promise<void> {
  const connection = await initDatabase();
  await connection.executeAsync(
    'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)',
    [key, value],
  );
}
