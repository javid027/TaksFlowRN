/**
 * The app's SQLite database.
 *
 * What runs where:
 *  - `openDatabaseSync` is a JSI call into expo-sqlite's native module (C++
 *    wrapping the bundled SQLite library). It opens/creates
 *    `<app data dir>/SQLite/taskflow.db`, the same location on both platforms
 *    relative to the app sandbox (Android: /data/data/<pkg>/files/SQLite,
 *    iOS: Documents/SQLite).
 *  - `*Async` queries run on a native background thread; the Promise resolves
 *    back on the JS thread. The UI thread is never blocked by a query.
 *
 * Pragmas set on every open:
 *  - `journal_mode = WAL`: readers don't block the writer; faster commits on mobile.
 *  - `foreign_keys = ON`: SQLite ships with FK enforcement OFF per connection,
 *    so ON DELETE CASCADE / SET NULL do nothing until you turn this on.
 *
 * Transactions use `withTransactionAsync` (this connection), NOT
 * `withExclusiveTransactionAsync`. The exclusive variant opens a second
 * connection where `foreign_keys` is OFF, and the pragma is a no-op inside a
 * transaction, so cascades would silently not run. Interleaving isn't a risk
 * because every write goes through one serialized queue (see persistence.ts).
 *
 * Android analogy: `Room.databaseBuilder(...).build()` + `RoomDatabase.Callback`.
 * Flutter analogy: `openDatabase(path, version:, onCreate:, onUpgrade:)` (sqflite).
 */
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import { MIGRATIONS, SCHEMA_VERSION } from './migrations';

const DATABASE_NAME = 'taskflow.db';

let db: SQLiteDatabase | null = null;

/** Lazily opened singleton. Opening is cheap and synchronous (JSI). */
export function getDatabase(): SQLiteDatabase {
  if (!db) {
    db = openDatabaseSync(DATABASE_NAME);
  }
  return db;
}

export interface MigrationResult {
  from: number;
  to: number;
  /** True when the database was just created (v0 → latest). Used for dev seeding. */
  created: boolean;
}

/** Brings the schema up to SCHEMA_VERSION. Idempotent; safe to call on every launch. */
export async function migrateDatabase(): Promise<MigrationResult> {
  const database = getDatabase();
  await database.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const row = await database.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const from = row?.user_version ?? 0;

  if (from > SCHEMA_VERSION) {
    // A newer app version wrote this file (e.g. after a downgrade). Refuse rather than corrupt it.
    throw new Error(`Database schema v${from} is newer than this app (v${SCHEMA_VERSION}).`);
  }

  for (let version = from; version < SCHEMA_VERSION; version++) {
    const sql = MIGRATIONS[version];
    if (sql === undefined) break;
    // Each step is atomic: a failure leaves the database at the previous version.
    await database.withTransactionAsync(async () => {
      await database.execAsync(sql);
      // PRAGMA doesn't accept bound parameters; `version` is a trusted integer.
      await database.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }

  return { from, to: SCHEMA_VERSION, created: from === 0 };
}
