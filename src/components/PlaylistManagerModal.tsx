import React, { useState } from 'react';
import {
  CheckCircle2,
  DownloadCloud,
  FileUp,
  Globe,
  ListPlus,
  RefreshCw,
  Server,
  ShieldCheck,
  Trash2,
  Tv,
  X,
} from 'lucide-react';
import type { Channel, EpgProgram, EpgSource, Playlist } from '../types/iptv';
import { PUBLIC_IPTV_PACKS, type PublicPackPreset } from '../utils/defaultPlaylists';
import { parseM3uPlaylist, parseXmltvEpg } from '../utils/m3uParser';
import { fetchIptvResource, isNativeCapacitorApp } from '../utils/platform';

interface PlaylistManagerModalProps {
  playlists: Playlist[];
  epgSources: EpgSource[];
  onAddPlaylist: (playlist: Playlist, channels: Channel[]) => void;
  onUpdatePlaylist: (playlist: Playlist, updatedChannels?: Channel[]) => void;
  onDeletePlaylist: (playlistId: string) => void;
  onAddEpgSource: (source: EpgSource, programs: EpgProgram[]) => void;
  onDeleteEpgSource: (sourceId: string) => void;
  onClose: () => void;
}

type ManagerTab = 'm3u' | 'xtream' | 'public' | 'epg';

export const PlaylistManagerModal: React.FC<PlaylistManagerModalProps> = ({
  playlists,
  epgSources,
  onAddPlaylist,
  onUpdatePlaylist,
  onDeletePlaylist,
  onAddEpgSource,
  onDeleteEpgSource,
  onClose,
}) => {
  const [tab, setTab] = useState<ManagerTab>('m3u');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // M3U form
  const [m3uName, setM3uName] = useState('');
  const [m3uUrl, setM3uUrl] = useState('');
  const [m3uRaw, setM3uRaw] = useState('');
  const [m3uProxy, setM3uProxy] = useState(true);

  // Xtream form
  const [xtName, setXtName] = useState('');
  const [xtServer, setXtServer] = useState('');
  const [xtUser, setXtUser] = useState('');
  const [xtPass, setXtPass] = useState('');
  const [xtProxy, setXtProxy] = useState(true);

  // EPG form
  const [epgName, setEpgName] = useState('');
  const [epgUrl, setEpgUrl] = useState('');

  const handleImportM3uUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!m3uUrl.trim() && !m3uRaw.trim()) {
      setStatusMsg({ type: 'err', text: 'Enter an M3U URL or paste M3U playlist content.' });
      return;
    }

    setLoading(true);
    setStatusMsg(null);
    try {
      let text = m3uRaw.trim();
      let sourceType: Playlist['type'] = 'm3u_file';

      if (m3uUrl.trim()) {
        sourceType = 'm3u_url';
        const res = await fetchIptvResource(m3uUrl.trim());
        if (!res.ok) throw new Error(`HTTP ${res.status} fetching M3U`);
        text = await res.text();
      }

      const id = `pl_${Date.now()}`;
      const parsed = parseM3uPlaylist(text, id, { defaultProxy: m3uProxy });
      if (parsed.length === 0) {
        throw new Error('No valid stream URLs found inside playlist.');
      }

      const playlist: Playlist = {
        id,
        name: m3uName.trim() || (m3uUrl.trim() ? new URL(m3uUrl.trim()).hostname : 'Custom M3U'),
        type: sourceType,
        url: m3uUrl.trim() || undefined,
        useProxy: m3uProxy,
        enabled: true,
        channelCount: parsed.length,
        updatedAt: Date.now(),
      };

      onAddPlaylist(playlist, parsed);
      setM3uName('');
      setM3uUrl('');
      setM3uRaw('');
      setStatusMsg({
        type: 'ok',
        text: `Imported ${parsed.length} channels into "${playlist.name}".`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to import playlist.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setStatusMsg(null);
    try {
      const text = await file.text();
      const id = `pl_${Date.now()}`;
      const parsed = parseM3uPlaylist(text, id, { defaultProxy: m3uProxy });
      if (parsed.length === 0) {
        throw new Error('Selected file contains no valid IPTV stream URLs.');
      }
      const playlist: Playlist = {
        id,
        name: m3uName.trim() || file.name.replace(/\.(m3u8?|txt)$/i, ''),
        type: 'm3u_file',
        useProxy: m3uProxy,
        enabled: true,
        channelCount: parsed.length,
        updatedAt: Date.now(),
      };
      onAddPlaylist(playlist, parsed);
      setStatusMsg({
        type: 'ok',
        text: `Loaded ${parsed.length} channels from ${file.name}.`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Could not parse M3U file.',
      });
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  const handleImportXtream = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!xtServer.trim() || !xtUser.trim() || !xtPass.trim()) {
      setStatusMsg({ type: 'err', text: 'Server URL, username, and password are required.' });
      return;
    }

    setLoading(true);
    setStatusMsg(null);
    try {
      const cleanServer = xtServer.trim().replace(/\/+$/, '');
      const callApi = async (action: string) => {
        if (isNativeCapacitorApp()) {
          const directUrl = `${cleanServer}/player_api.php?username=${encodeURIComponent(
            xtUser.trim()
          )}&password=${encodeURIComponent(xtPass.trim())}&action=${encodeURIComponent(action)}`;
          const res = await fetch(directUrl);
          if (!res.ok) throw new Error(`Xtream API error (${res.status})`);
          return res.json();
        }
        const res = await fetch('/api/xtream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            serverUrl: cleanServer,
            username: xtUser.trim(),
            password: xtPass.trim(),
            action,
          }),
        });
        if (!res.ok) throw new Error(`Xtream API error (${res.status})`);
        return res.json();
      };

      const [liveCats, liveStreams, vodStreams] = await Promise.all([
        callApi('get_live_categories').catch(() => []),
        callApi('get_live_streams'),
        callApi('get_vod_streams').catch(() => []),
      ]);

      const catMap = new Map<string, string>();
      if (Array.isArray(liveCats)) {
        for (const cat of liveCats) {
          if (cat?.category_id && cat?.category_name) {
            catMap.set(String(cat.category_id), String(cat.category_name));
          }
        }
      }

      const id = `xt_${Date.now()}`;
      const channels: Channel[] = [];
      let chNum = 1;

      if (Array.isArray(liveStreams)) {
        for (const item of liveStreams) {
          const streamId = item.stream_id;
          if (!streamId) continue;
          const url = `${cleanServer}/live/${encodeURIComponent(xtUser.trim())}/${encodeURIComponent(xtPass.trim())}/${streamId}.m3u8`;
          channels.push({
            id: `${id}_live_${streamId}`,
            playlistId: id,
            number: Number(item.num) || chNum,
            name: String(item.name || `Channel ${chNum}`),
            url,
            logo: item.stream_icon ? String(item.stream_icon) : undefined,
            group: catMap.get(String(item.category_id)) || 'Live TV',
            tvgId: item.epg_channel_id ? String(item.epg_channel_id) : undefined,
            catchup: Boolean(item.tv_archive),
            catchupDays: Number(item.tv_archive_duration) || undefined,
            useProxy: xtProxy,
          });
          chNum += 1;
        }
      }

      if (Array.isArray(vodStreams)) {
        for (const vod of vodStreams.slice(0, 500)) {
          const streamId = vod.stream_id;
          if (!streamId) continue;
          const ext = vod.container_extension || 'mp4';
          const url = `${cleanServer}/movie/${encodeURIComponent(xtUser.trim())}/${encodeURIComponent(xtPass.trim())}/${streamId}.${ext}`;
          channels.push({
            id: `${id}_vod_${streamId}`,
            playlistId: id,
            number: chNum,
            name: String(vod.name || `Movie ${chNum}`),
            url,
            logo: vod.stream_icon ? String(vod.stream_icon) : undefined,
            group: 'Xtream VOD',
            isVod: true,
            useProxy: xtProxy,
          });
          chNum += 1;
        }
      }

      if (channels.length === 0) {
        throw new Error('Xtream server returned 0 channels.');
      }

      const playlist: Playlist = {
        id,
        name: xtName.trim() || new URL(cleanServer).hostname,
        type: 'xtream',
        xtreamServer: cleanServer,
        xtreamUsername: xtUser.trim(),
        xtreamPassword: xtPass.trim(),
        useProxy: xtProxy,
        enabled: true,
        channelCount: channels.length,
        updatedAt: Date.now(),
      };

      onAddPlaylist(playlist, channels);
      setStatusMsg({
        type: 'ok',
        text: `Connected Xtream portal "${playlist.name}" (${channels.length} streams).`,
      });
      setXtName('');
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to connect Xtream portal.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleImportPublicPack = async (pack: PublicPackPreset) => {
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetchIptvResource(pack.url);
      if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${pack.name}`);
      const text = await res.text();
      const id = `pack_${pack.id}_${Date.now()}`;
      const parsed = parseM3uPlaylist(text, id, { defaultProxy: true });
      if (parsed.length === 0) {
        throw new Error('No playable streams returned by pack.');
      }
      const playlist: Playlist = {
        id,
        name: pack.name,
        type: 'm3u_url',
        url: pack.url,
        useProxy: true,
        enabled: true,
        channelCount: parsed.length,
        updatedAt: Date.now(),
      };
      onAddPlaylist(playlist, parsed);
      setStatusMsg({
        type: 'ok',
        text: `Added ${parsed.length} free channels from ${pack.name}.`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to fetch public pack.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleImportEpgUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!epgUrl.trim()) {
      setStatusMsg({ type: 'err', text: 'Enter an XMLTV EPG URL.' });
      return;
    }
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetchIptvResource(epgUrl.trim());
      if (!res.ok) throw new Error(`HTTP ${res.status} fetching EPG XML`);
      const xml = await res.text();
      const programs = parseXmltvEpg(xml);
      if (programs.length === 0) {
        throw new Error('No programs within current 48h window found in XMLTV file.');
      }
      const source: EpgSource = {
        id: `epg_${Date.now()}`,
        name: epgName.trim() || new URL(epgUrl.trim()).hostname,
        url: epgUrl.trim(),
        programCount: programs.length,
        updatedAt: Date.now(),
      };
      onAddEpgSource(source, programs);
      setEpgName('');
      setEpgUrl('');
      setStatusMsg({
        type: 'ok',
        text: `Loaded ${programs.length} EPG program slots from ${source.name}.`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to parse XMLTV EPG.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshPlaylist = async (pl: Playlist) => {
    if (!pl.url) return;
    setLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetchIptvResource(pl.url);
      if (!res.ok) throw new Error(`HTTP ${res.status} refreshing playlist`);
      const text = await res.text();
      const parsed = parseM3uPlaylist(text, pl.id, { defaultProxy: pl.useProxy });
      onUpdatePlaylist(
        { ...pl, channelCount: parsed.length, updatedAt: Date.now() },
        parsed
      );
      setStatusMsg({
        type: 'ok',
        text: `Refreshed "${pl.name}" (${parsed.length} channels).`,
      });
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Refresh failed.',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl bg-[#0D1320] border border-slate-800 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <ListPlus className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="font-display text-base font-semibold text-white">
                Playlists & EPG Sources
              </h2>
              <p className="text-xs text-slate-400">
                Unlimited free M3U playlists, Xtream Codes portals, and XMLTV guides
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
            aria-label="Close playlists"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Body */}
        <div className="flex-1 overflow-y-auto tivi-scroll p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Importer Tabs */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#080C14] border border-slate-800">
              {(
                [
                  { id: 'm3u', label: 'M3U / File' },
                  { id: 'xtream', label: 'Xtream Codes' },
                  { id: 'public', label: 'Free Public Packs' },
                  { id: 'epg', label: 'XMLTV EPG' },
                ] as Array<{ id: ManagerTab; label: string }>
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id);
                    setStatusMsg(null);
                  }}
                  className={`flex-1 min-w-[90px] px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    tab === t.id
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {statusMsg && (
              <div
                className={`px-4 py-3 rounded-xl border text-xs flex items-center gap-2 ${
                  statusMsg.type === 'ok'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{statusMsg.text}</span>
              </div>
            )}

            {tab === 'm3u' && (
              <form onSubmit={handleImportM3uUrl} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Playlist Name
                  </label>
                  <input
                    type="text"
                    value={m3uName}
                    onChange={(e) => setM3uName(e.target.value)}
                    placeholder="e.g., My Home IPTV or Sports List"
                    className="w-full h-11 px-3.5 rounded-lg bg-[#080C14] border border-slate-800 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    M3U / M3U8 URL
                  </label>
                  <input
                    type="url"
                    value={m3uUrl}
                    onChange={(e) => setM3uUrl(e.target.value)}
                    placeholder="https://example.com/playlist.m3u"
                    className="w-full h-11 px-3.5 rounded-lg bg-[#080C14] border border-slate-800 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Or Paste Raw #EXTM3U Content
                  </label>
                  <textarea
                    rows={4}
                    value={m3uRaw}
                    onChange={(e) => setM3uRaw(e.target.value)}
                    placeholder={'#EXTM3U\n#EXTINF:-1 group-title="News",Channel 1\nhttps://...m3u8'}
                    className="w-full p-3 rounded-lg bg-[#080C14] border border-slate-800 text-xs font-mono-tabular text-slate-200 focus:outline-none focus:border-sky-400"
                  />
                </div>

                <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={m3uProxy}
                    onChange={(e) => setM3uProxy(e.target.checked)}
                    className="w-4 h-4 accent-sky-500 rounded"
                  />
                  <span>Route streams through built-in CORS Proxy (recommended for external playlists)</span>
                </label>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={loading}
                    className="min-h-[42px] px-5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
                  >
                    <DownloadCloud className="w-4 h-4" />
                    {loading ? 'Importing…' : 'Add M3U Playlist'}
                  </button>

                  <label className="min-h-[42px] px-4 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 inline-flex items-center gap-2 cursor-pointer">
                    <FileUp className="w-4 h-4 text-sky-400" />
                    Upload .m3u File
                    <input
                      type="file"
                      accept=".m3u,.m3u8,.txt"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </form>
            )}

            {tab === 'xtream' && (
              <form onSubmit={handleImportXtream} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Portal Label
                  </label>
                  <input
                    type="text"
                    value={xtName}
                    onChange={(e) => setXtName(e.target.value)}
                    placeholder="My Xtream Provider"
                    className="w-full h-11 px-3.5 rounded-lg bg-[#080C14] border border-slate-800 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Server URL
                  </label>
                  <input
                    type="url"
                    required
                    value={xtServer}
                    onChange={(e) => setXtServer(e.target.value)}
                    placeholder="http://portal.example.com:8080"
                    className="w-full h-11 px-3.5 rounded-lg bg-[#080C14] border border-slate-800 text-sm text-white focus:outline-none focus:border-sky-400"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Username
                    </label>
                    <input
                      type="text"
                      required
                      value={xtUser}
                      onChange={(e) => setXtUser(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-lg bg-[#080C14] border border-slate-800 text-sm text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      value={xtPass}
                      onChange={(e) => setXtPass(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-lg bg-[#080C14] border border-slate-800 text-sm text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2.5 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={xtProxy}
                    onChange={(e) => setXtProxy(e.target.checked)}
                    className="w-4 h-4 accent-sky-500 rounded"
                  />
                  <span>Proxy HLS streams via server to bypass browser CORS</span>
                </label>

                <button
                  type="submit"
                  disabled={loading}
                  className="min-h-[42px] px-5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
                >
                  <Server className="w-4 h-4" />
                  {loading ? 'Connecting…' : 'Connect Xtream Codes'}
                </button>
              </form>
            )}

            {tab === 'public' && (
              <div className="space-y-3">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Import open, community-curated free-to-air broadcast directories from IPTV-org with one click.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PUBLIC_IPTV_PACKS.map((pack) => (
                    <button
                      key={pack.id}
                      type="button"
                      disabled={loading}
                      onClick={() => handleImportPublicPack(pack)}
                      className="p-3.5 rounded-xl bg-[#080C14] hover:bg-slate-800/80 border border-slate-800 hover:border-sky-500/40 text-left transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-medium text-slate-100">
                          {pack.name}
                        </span>
                        <Globe className="w-4 h-4 text-sky-400 shrink-0" />
                      </div>
                      <p className="text-xs text-slate-400 mt-1">{pack.subtitle}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'epg' && (
              <div className="space-y-5">
                <form onSubmit={handleImportEpgUrl} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      EPG Source Name
                    </label>
                    <input
                      type="text"
                      value={epgName}
                      onChange={(e) => setEpgName(e.target.value)}
                      placeholder="e.g., Indonesia / Global XMLTV"
                      className="w-full h-11 px-3.5 rounded-lg bg-[#080C14] border border-slate-800 text-sm text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">
                      XMLTV URL (.xml)
                    </label>
                    <input
                      type="url"
                      required
                      value={epgUrl}
                      onChange={(e) => setEpgUrl(e.target.value)}
                      placeholder="https://example.com/guide.xml"
                      className="w-full h-11 px-3.5 rounded-lg bg-[#080C14] border border-slate-800 text-sm text-white focus:outline-none focus:border-sky-400"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={loading}
                    className="min-h-[42px] px-5 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold text-xs inline-flex items-center gap-2 cursor-pointer"
                  >
                    <DownloadCloud className="w-4 h-4" />
                    {loading ? 'Loading EPG…' : 'Load XMLTV Guide'}
                  </button>
                </form>

                {epgSources.length > 0 && (
                  <div className="pt-3 border-t border-slate-800 space-y-2">
                    <h3 className="text-xs font-semibold text-slate-400">Loaded EPG Sources</h3>
                    {epgSources.map((src) => (
                      <div
                        key={src.id}
                        className="px-3.5 py-2.5 rounded-lg bg-[#080C14] border border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-slate-200 truncate">{src.name}</p>
                          <p className="text-[11px] text-slate-500 font-mono-tabular">
                            {src.programCount} programs
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteEpgSource(src.id)}
                          className="p-2 text-slate-400 hover:text-rose-400 cursor-pointer"
                          aria-label="Delete EPG source"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Active Playlists */}
          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-slate-800 pt-5 lg:pt-0 lg:pl-6 flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display text-sm font-semibold text-white">
                Active Playlists
              </h3>
              <span className="font-mono-tabular text-xs text-slate-400">
                {playlists.length} total
              </span>
            </div>

            <div className="space-y-2.5 overflow-y-auto tivi-scroll flex-1 pr-1">
              {playlists.map((pl) => (
                <div
                  key={pl.id}
                  className={`p-3.5 rounded-xl border transition-colors ${
                    pl.enabled
                      ? 'bg-[#080C14] border-slate-800'
                      : 'bg-[#080C14]/50 border-slate-800/50 opacity-60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Tv className="w-4 h-4 text-sky-400 shrink-0" />
                        <span className="font-display text-sm font-medium text-slate-100 truncate">
                          {pl.name}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-slate-400 font-mono-tabular">
                        <span>{pl.channelCount} channels</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-sans uppercase text-[11px]">{pl.type}</span>
                      </div>
                    </div>

                    <label className="inline-flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={pl.enabled}
                        onChange={() => onUpdatePlaylist({ ...pl, enabled: !pl.enabled })}
                        className="w-4 h-4 accent-sky-500"
                      />
                    </label>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdatePlaylist({ ...pl, useProxy: !pl.useProxy })}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                        pl.useProxy
                          ? 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {pl.useProxy ? 'Proxy On' : 'Direct'}
                    </button>

                    <div className="flex items-center gap-1">
                      {pl.url && (
                        <button
                          type="button"
                          disabled={loading}
                          onClick={() => handleRefreshPlaylist(pl)}
                          className="p-1.5 rounded-md text-slate-400 hover:text-sky-300 hover:bg-slate-800 cursor-pointer"
                          title="Refresh playlist"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeletePlaylist(pl.id)}
                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800 cursor-pointer"
                        title="Remove playlist"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
