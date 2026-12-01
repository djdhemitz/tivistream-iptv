import type { Channel, EpgProgram, Playlist } from '../types/iptv';

export const BUILTIN_PLAYLIST_ID = 'builtin_starter_free';

export const BUILTIN_PLAYLIST: Playlist = {
  id: BUILTIN_PLAYLIST_ID,
  name: 'Starter Free-to-Air & Test Streams',
  type: 'builtin',
  useProxy: false,
  enabled: true,
  channelCount: 10,
  updatedAt: Date.now(),
};

/**
 * Curated publicly accessible, legal, CORS-friendly HLS / MP4 streams
 * so playback works immediately out of the box, alongside one-click
 * importers for IPTV-org open country/genre lists and custom M3U/Xtream.
 */
export const BUILTIN_CHANNELS: Channel[] = [
  {
    id: 'builtin_mux_bbb',
    playlistId: BUILTIN_PLAYLIST_ID,
    number: 1,
    name: 'Open Cinema 4K (Big Buck Bunny)',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    group: 'Open Cinema',
    tvgId: 'open.cinema.bbb',
    catchup: false,
  },
  {
    id: 'builtin_unified_tos',
    playlistId: BUILTIN_PLAYLIST_ID,
    number: 2,
    name: 'Sci-Fi Showcase (Tears of Steel)',
    url: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
    group: 'Open Cinema',
    tvgId: 'open.cinema.tos',
    catchup: false,
  },
  {
    id: 'builtin_apple_bipbop',
    playlistId: BUILTIN_PLAYLIST_ID,
    number: 3,
    name: 'HLS Reference Live Feed',
    url: 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8',
    group: 'Broadcast Test',
    tvgId: 'broadcast.apple.ref',
    catchup: false,
  },
  {
    id: 'builtin_akamai_sintel',
    playlistId: BUILTIN_PLAYLIST_ID,
    number: 4,
    name: 'Sintel Animation HD',
    url: 'https://bitdash-a.akamaihd.net/content/sintel/hls/playlist.m3u8',
    group: 'Open Cinema',
    tvgId: 'open.cinema.sintel',
    catchup: false,
  },
  {
    id: 'builtin_mux_arte',
    playlistId: BUILTIN_PLAYLIST_ID,
    number: 5,
    name: 'Mux Adaptive Live Test',
    url: 'https://test-streams.mux.dev/pts_shift/master.m3u8',
    group: 'Broadcast Test',
    tvgId: 'broadcast.mux.live',
    catchup: false,
  },
  {
    id: 'builtin_dw_english',
    playlistId: BUILTIN_PLAYLIST_ID,
    number: 6,
    name: 'DW English News (Live)',
    url: 'https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8',
    group: 'World News',
    tvgId: 'dw.english',
    catchup: false,
  },
  {
    id: 'builtin_nhk_world',
    playlistId: BUILTIN_PLAYLIST_ID,
    number: 7,
    name: 'NHK World Japan (Live)',
    url: 'https://nhkwlive-ojp.akamaized.net/hls/live/2003459/nhkwlive-ojp-en/index.m3u8',
    group: 'World News',
    tvgId: 'nhk.world',
    catchup: false,
  },
  {
    id: 'builtin_france24_en',
    playlistId: BUILTIN_PLAYLIST_ID,
    number: 8,
    name: 'France 24 English (Live)',
    url: 'https://static.france24.com/live/F24_EN_HI_HLS/live_web.m3u8',
    group: 'World News',
    tvgId: 'france24.en',
    useProxy: true,
    catchup: false,
  },
  {
    id: 'builtin_redbull_tv',
    playlistId: BUILTIN_PLAYLIST_ID,
    number: 9,
    name: 'Red Bull TV Sports & Action',
    url: 'https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8',
    group: 'Sports & Action',
    tvgId: 'redbull.tv',
    catchup: false,
  },
  {
    id: 'builtin_blender_cosmos',
    playlistId: BUILTIN_PLAYLIST_ID,
    number: 10,
    name: 'Blender VOD — Elephant Dream',
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    group: 'VOD Movies',
    tvgId: 'vod.blender.ed',
    isVod: true,
    catchup: false,
  },
];

export interface PublicPackPreset {
  id: string;
  name: string;
  subtitle: string;
  url: string;
}

export const PUBLIC_IPTV_PACKS: PublicPackPreset[] = [
  {
    id: 'iptv_org_id',
    name: 'Indonesia Free TV (IPTV-org)',
    subtitle: 'Public free-to-air Indonesian channels',
    url: 'https://iptv-org.github.io/iptv/countries/id.m3u',
  },
  {
    id: 'iptv_org_news',
    name: 'Global News Networks',
    subtitle: 'International 24/7 news broadcasts',
    url: 'https://iptv-org.github.io/iptv/categories/news.m3u',
  },
  {
    id: 'iptv_org_sports',
    name: 'Global Sports Free-to-Air',
    subtitle: 'Public sports & motorsport streams',
    url: 'https://iptv-org.github.io/iptv/categories/sports.m3u',
  },
  {
    id: 'iptv_org_movies',
    name: 'Free Movies & Cinema',
    subtitle: 'Public domain & ad-free cinema channels',
    url: 'https://iptv-org.github.io/iptv/categories/movies.m3u',
  },
  {
    id: 'iptv_org_music',
    name: 'Music & Live Radio TV',
    subtitle: '24/7 music video and concert channels',
    url: 'https://iptv-org.github.io/iptv/categories/music.m3u',
  },
  {
    id: 'iptv_org_kids',
    name: 'Kids & Family Animation',
    subtitle: 'Public kids programming streams',
    url: 'https://iptv-org.github.io/iptv/categories/kids.m3u',
  },
];

/**
 * Generates clean, accurate schedule slots for the built-in starter channels
 * aligned to current half-hour broadcast blocks.
 */
export function buildStarterEpg(): EpgProgram[] {
  const now = Date.now();
  const baseHour = Math.floor(now / (30 * 60 * 1000)) * (30 * 60 * 1000) - 60 * 60 * 1000;

  const scheduleMap: Record<string, Array<{ title: string; desc: string; cat: string }>> = {
    'open.cinema.bbb': [
      { title: 'Big Buck Bunny — Director Master', desc: 'Blender Institute open-source 3D animated short in adaptive HLS.', cat: 'Animation' },
      { title: 'Open Source Animation Showcase', desc: 'Behind-the-scenes rendering showcase and color grading test.', cat: 'Documentary' },
      { title: 'Big Buck Bunny — Surround Mix', desc: 'Full-length open movie presentation with multi-bitrate streaming.', cat: 'Animation' },
    ],
    'open.cinema.tos': [
      { title: 'Tears of Steel — 4K VFX Reel', desc: 'Live-action sci-fi short produced in Amsterdam with open VFX.', cat: 'Sci-Fi' },
      { title: 'Digital Compositing Breakdown', desc: 'Camera tracking and motion capture engineering breakdown.', cat: 'Tech' },
      { title: 'Tears of Steel — Feature Presentation', desc: 'Uninterrupted adaptive stream of the Blender Mango project.', cat: 'Sci-Fi' },
    ],
    'broadcast.apple.ref': [
      { title: 'fMP4 Low-Latency Calibration', desc: 'Multi-track adaptive streaming test signal with timecode sync.', cat: 'Engineering' },
      { title: 'Audio-Video Sync Reference', desc: 'Frame-accurate broadcast synchronization diagnostic feed.', cat: 'Engineering' },
      { title: 'Multi-Angle Bitrate Ladder', desc: 'Continuous ABR switching test feed.', cat: 'Engineering' },
    ],
    'open.cinema.sintel': [
      { title: 'Sintel — Fantasy Short Film', desc: 'A young woman searches for her companion dragon in a vast world.', cat: 'Fantasy' },
      { title: 'Sintel Score & Sound Design', desc: 'Orchestral soundtrack recording session and foley study.', cat: 'Music' },
      { title: 'Sintel — Encore Screening', desc: 'High-definition adaptive streaming broadcast.', cat: 'Fantasy' },
    ],
    'broadcast.mux.live': [
      { title: 'Live Encoder Diagnostic Stream', desc: 'PTS continuity and segment boundary verification stream.', cat: 'Engineering' },
      { title: 'Adaptive ABR Health Feed', desc: 'Continuous live packet delivery test.', cat: 'Engineering' },
    ],
    'dw.english': [
      { title: 'DW News — Global Desk', desc: 'Breaking international news, geopolitics, and European affairs.', cat: 'News' },
      { title: 'Business & Markets Live', desc: 'Global market wrap, tech innovation, and trade analysis.', cat: 'Business' },
      { title: 'DW Documentary', desc: 'In-depth investigative reporting from correspondents worldwide.', cat: 'Documentary' },
    ],
    'nhk.world': [
      { title: 'NHK Newsline', desc: 'Up-to-the-minute news from Tokyo, Asia-Pacific, and around the globe.', cat: 'News' },
      { title: 'Science View', desc: 'Exploring cutting-edge Japanese science, robotics, and design.', cat: 'Science' },
      { title: 'Core Kyoto', desc: 'Cultural heritage and craftsmanship across historic Japan.', cat: 'Culture' },
    ],
    'france24.en': [
      { title: 'France 24 Live News', desc: 'International headlines, live press briefings, and analysis from Paris.', cat: 'News' },
      { title: 'The Debate', desc: 'Live panel discussion on global affairs and diplomacy.', cat: 'Talk' },
      { title: 'Tech 24', desc: 'Weekly roundup of emerging consumer technology and digital policy.', cat: 'Tech' },
    ],
    'redbull.tv': [
      { title: 'Red Bull Cliff Diving Highlights', desc: 'World Series competition highlights from coastal cliffs.', cat: 'Sports' },
      { title: 'UCI Mountain Bike World Cup', desc: 'Downhill and cross-country racing coverage.', cat: 'Sports' },
      { title: 'Motorsport & Drift Masters', desc: 'High-speed drift and rally racing specials.', cat: 'Motorsport' },
    ],
  };

  const programs: EpgProgram[] = [];
  for (const [channelId, items] of Object.entries(scheduleMap)) {
    for (let slot = 0; slot < 12; slot++) {
      const start = baseHour + slot * 30 * 60 * 1000;
      const end = start + 30 * 60 * 1000;
      const item = items[slot % items.length];
      programs.push({
        id: `${channelId}_${start}`,
        channelId,
        title: item.title,
        description: item.desc,
        category: item.cat,
        start,
        end,
      });
    }
  }
  return programs;
}
