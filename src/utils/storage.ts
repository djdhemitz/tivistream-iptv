import type { Channel, EpgProgram, EpgSource, MultiViewSlot, PlayerSettings, Playlist } from '../types/iptv';

const DB_NAME = 'tivistream_db_v1';
const DB_VERSION = 1;
const STORE_NAME = 'iptv_store';

const SETTINGS_KEY = 'tivistream_settings_v1';
const FAVORITES_KEY = 'tivistream_favorites_v1';
const HIDDEN_KEY = 'tivistream_hidden_v1';
const HISTORY_KEY = 'tivistream_history_v1';
const LAST_CHANNEL_KEY = 'tivistream_last_channel_v1';
const REMINDERS_KEY = 'tivistream_reminders_v1';
const MULTIVIEW_KEY = 'tivistream_multiview_v1';

export const DEFAULT_SETTINGS: PlayerSettings = {
  clockFormat: '24h',
  defaultProxy: false,
  aspectMode: 'contain',
  autoHideControlsMs: 4500,
  showChannelNumbers: true,
  parentalPin: '0000',
  lockedGroups: [],
  sleepTimerMinutes: null,
  volume: 0.85,
  muted: false,
  uiScale: 'comfortable',
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback silent if private mode blocks IDB
  }
}

export async function loadPlaylists(): Promise<Playlist[] | null> {
  return idbGet<Playlist[]>('playlists');
}

export async function savePlaylists(playlists: Playlist[]): Promise<void> {
  return idbSet('playlists', playlists);
}

export async function loadChannels(): Promise<Channel[] | null> {
  return idbGet<Channel[]>('channels');
}

export async function saveChannels(channels: Channel[]): Promise<void> {
  return idbSet('channels', channels);
}

export async function loadEpgPrograms(): Promise<EpgProgram[] | null> {
  return idbGet<EpgProgram[]>('epg_programs');
}

export async function saveEpgPrograms(programs: EpgProgram[]): Promise<void> {
  return idbSet('epg_programs', programs);
}

export async function loadEpgSources(): Promise<EpgSource[] | null> {
  return idbGet<EpgSource[]>('epg_sources');
}

export async function saveEpgSources(sources: EpgSource[]): Promise<void> {
  return idbSet('epg_sources', sources);
}

export function loadSettings(): PlayerSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: PlayerSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export function loadStringList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStringList(key: string, items: string[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export const STORAGE_KEYS = {
  FAVORITES_KEY,
  HIDDEN_KEY,
  HISTORY_KEY,
  LAST_CHANNEL_KEY,
  REMINDERS_KEY,
  MULTIVIEW_KEY,
};

export function loadMultiViewSlots(): MultiViewSlot[] {
  try {
    const raw = localStorage.getItem(MULTIVIEW_KEY);
    if (!raw) {
      return [
        { slotIndex: 0, channelId: null },
        { slotIndex: 1, channelId: null },
        { slotIndex: 2, channelId: null },
        { slotIndex: 3, channelId: null },
      ];
    }
    return JSON.parse(raw);
  } catch {
    return [
      { slotIndex: 0, channelId: null },
      { slotIndex: 1, channelId: null },
      { slotIndex: 2, channelId: null },
      { slotIndex: 3, channelId: null },
    ];
  }
}

export function saveMultiViewSlots(slots: MultiViewSlot[]): void {
  try {
    localStorage.setItem(MULTIVIEW_KEY, JSON.stringify(slots));
  } catch {
    // ignore
  }
}
