export type PlaylistSourceType = 'm3u_url' | 'm3u_file' | 'xtream' | 'builtin';

export interface Playlist {
  id: string;
  name: string;
  type: PlaylistSourceType;
  url?: string;
  xtreamServer?: string;
  xtreamUsername?: string;
  xtreamPassword?: string;
  epgUrl?: string;
  useProxy: boolean;
  enabled: boolean;
  channelCount: number;
  updatedAt: number;
}

export interface Channel {
  id: string;
  playlistId: string;
  number: number;
  name: string;
  url: string;
  logo?: string;
  group: string;
  tvgId?: string;
  tvgName?: string;
  userAgent?: string;
  catchup?: boolean;
  catchupDays?: number;
  isVod?: boolean;
  useProxy?: boolean;
}

export interface EpgProgram {
  id: string;
  channelId: string; // matches tvgId or channel.id
  title: string;
  description?: string;
  category?: string;
  start: number; // unix ms
  end: number;   // unix ms
}

export interface EpgSource {
  id: string;
  name: string;
  url?: string;
  programCount: number;
  updatedAt: number;
}

export type NavSection =
  | 'tv'
  | 'guide'
  | 'favorites'
  | 'search'
  | 'movies'
  | 'multiview'
  | 'playlists'
  | 'settings'
  | 'apk';

export type FocusColumn = 'nav' | 'groups' | 'channels';

export type AspectMode = 'contain' | 'cover' | 'fill' | '4:3';

export interface MultiViewSlot {
  slotIndex: number;
  channelId: string | null;
}

export interface PlayerSettings {
  clockFormat: '24h' | '12h';
  defaultProxy: boolean;
  aspectMode: AspectMode;
  autoHideControlsMs: number;
  showChannelNumbers: boolean;
  parentalPin: string;
  lockedGroups: string[];
  sleepTimerMinutes: number | null;
  volume: number;
  muted: boolean;
  uiScale: 'compact' | 'comfortable' | 'tv';
}

export interface StreamTelemetry {
  width: number;
  height: number;
  bitrateKbps?: number;
  fps?: number;
  audioCodec?: string;
  levelLabel: string;
  isLive: boolean;
  buffering: boolean;
  usingProxy: boolean;
  error: string | null;
}
