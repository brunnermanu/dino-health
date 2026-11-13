import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { toDayKey } from '../domain/date';
import type { AppData } from '../domain/types';
import { parseAppData } from './storage';

/**
 * Offline backup without a backend: the whole save game as a JSON file.
 * Export → Android share sheet (Drive, mail, Files …); import → file picker.
 */
const BACKUP_KIND = 'health-dino-backup';

interface BackupFile {
  kind: typeof BACKUP_KIND;
  exportedAt: string;
  data: AppData;
}

export function backupFileName(now = new Date()): string {
  return `health-dino-spielstand-${toDayKey(now)}.json`;
}

export function serializeBackup(data: AppData, now = new Date()): string {
  // The purchase is bound to the Google account and restored via Google Play, not via the file.
  const settings = { ...data.settings, premium: false, devPremium: null };
  const file: BackupFile = { kind: BACKUP_KIND, exportedAt: now.toISOString(), data: { ...data, settings } };
  return JSON.stringify(file, null, 2);
}

/** Parses a backup file (or a raw save). Throws a readable error for anything else. */
export function parseBackup(text: string): AppData {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('Die Datei ist kein gültiger Spielstand (kein JSON).');
  }
  const file = json as Partial<BackupFile>;
  return parseAppData(file.kind === BACKUP_KIND ? file.data : json);
}

export async function exportBackup(data: AppData): Promise<void> {
  const name = backupFileName();
  const content = serializeBackup(data);
  if (Capacitor.isNativePlatform()) {
    const { uri } = await Filesystem.writeFile({ path: name, data: content, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: 'Health-Dino-Spielstand', text: 'Mein Health-Dino-Spielstand', url: uri, dialogTitle: 'Spielstand sichern' });
    return;
  }
  const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
