/**
 * Export all tasks and projects as JSON and open the native share sheet.
 *
 * Native pieces:
 *  - expo-file-system `File` (SDK 54+ object API): a JSI-backed handle; `write()`
 *    writes UTF-8 on a background thread. Cache dir = app-private and
 *    purgeable by the OS, the right place for a temporary export.
 *  - expo-sharing `shareAsync`: iOS → UIActivityViewController (AirDrop, Files,
 *    Mail…), Android → ACTION_SEND chooser via a FileProvider content:// URI
 *    (the config plugin registers the provider; raw file:// URIs are blocked
 *    across apps since Android 7).
 *
 * Android analogy: FileProvider + `Intent.createChooser(ACTION_SEND)`.
 * Flutter analogy: path_provider + share_plus.
 */
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { flushWrites } from '@/core/database/writeQueue';
import { buildExportSnapshot, exportFileName, serializeExport } from '@/features/tasks/data/exportSnapshot';
import { useTaskStore } from '@/features/tasks/store/taskStore';

export type ExportResult = { ok: true; taskCount: number } | { ok: false; reason: 'unavailable' | 'failed'; message?: string };

export async function exportAndShare(): Promise<ExportResult> {
  try {
    if (!(await Sharing.isAvailableAsync())) return { ok: false, reason: 'unavailable' };

    // Make sure every pending SQLite write landed. The export reads the store,
    // but a user exporting right after an edit expects that edit included.
    await flushWrites();
    const { tasks, projects } = useTaskStore.getState();

    const file = new File(Paths.cache, exportFileName());
    file.create({ overwrite: true });
    await file.write(serializeExport(buildExportSnapshot(tasks, projects)));

    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      UTI: 'public.json',
      dialogTitle: 'Export TaskFlow data',
    });
    return { ok: true, taskCount: tasks.length };
  } catch (error) {
    return { ok: false, reason: 'failed', message: error instanceof Error ? error.message : String(error) };
  }
}
