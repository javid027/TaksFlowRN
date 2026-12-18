/**
 * Data export: a versioned, self-describing JSON snapshot of the user's data.
 *
 * Pure function over domain models (no SQL, no React), so it's trivially
 * testable and reusable for a future "import". Phase 8 writes the string to a
 * file (expo-file-system) and opens the native share sheet (expo-sharing).
 *
 * `format` + `schemaVersion` let a later import detect and migrate old files,
 * the same idea as `PRAGMA user_version` for the database.
 */
import { SCHEMA_VERSION } from '@/core/database/database.constants';

import type { Project, Task } from '../model';

export interface ExportSnapshot {
  format: 'taskflow-export';
  schemaVersion: number;
  exportedAt: string;
  projects: Project[];
  tasks: Task[];
}

export function buildExportSnapshot(tasks: readonly Task[], projects: readonly Project[], now = new Date()): ExportSnapshot {
  return {
    format: 'taskflow-export',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    projects: [...projects],
    tasks: [...tasks],
  };
}

export function serializeExport(snapshot: ExportSnapshot): string {
  return JSON.stringify(snapshot, null, 2);
}

export function exportFileName(now = new Date()): string {
  return `taskflow-export-${now.toISOString().slice(0, 10)}.json`;
}
