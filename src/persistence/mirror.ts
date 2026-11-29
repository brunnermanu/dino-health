import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import type { AppData } from '../domain/types';
import { parseAppData, type StorageProfile } from './storage';

/**
 * Second copy of the save game as a file in the app's private data directory
 * (Android only). localStorage stays the primary store; the mirror is used to
 * restore the dinos if the WebView storage ever comes back empty or unreadable.
 * Survives app updates (same as localStorage), is removed on uninstall and is
 * excluded from cloud backups (data_extraction_rules.xml).
 */
const fileName = (profile: StorageProfile) => `savegame-${profile}.json`;
const enabled = () => Capacitor.isNativePlatform();

let timer: ReturnType<typeof setTimeout> | undefined;

/** Debounced write – called after every save. */
export function mirrorSave(data: AppData, profile: StorageProfile): void {
  if (!enabled()) return;
  // An empty game never replaces a mirrored one (e.g. right after a failed load).
  if (!data.dino && data.profile.roster.length === 0) return;
  clearTimeout(timer);
  timer = setTimeout(() => {
    void Filesystem.writeFile({
      path: fileName(profile),
      data: JSON.stringify(data),
      directory: Directory.Data,
      encoding: Encoding.UTF8,
    }).catch((error) => console.warn('Mirror save failed', error));
  }, 2_000);
}

/** The mirrored save, or null if there is none / it can't be read. */
export async function mirrorLoad(profile: StorageProfile): Promise<AppData | null> {
  if (!enabled()) return null;
  try {
    const { data } = await Filesystem.readFile({ path: fileName(profile), directory: Directory.Data, encoding: Encoding.UTF8 });
    const parsed = parseAppData(JSON.parse(typeof data === 'string' ? data : await data.text()));
    return parsed.dino || parsed.profile.roster.length ? parsed : null;
  } catch {
    return null;
  }
}

/** "App zurücksetzen" also removes the mirror. */
export async function mirrorClear(profile: StorageProfile): Promise<void> {
  if (!enabled()) return;
  clearTimeout(timer);
  await Filesystem.deleteFile({ path: fileName(profile), directory: Directory.Data }).catch(() => undefined);
}
