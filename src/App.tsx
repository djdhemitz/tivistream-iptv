import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bell, WifiOff } from 'lucide-react';
import type {
  AspectMode,
  Channel,
  EpgProgram,
  EpgSource,
  FocusColumn,
  MultiViewSlot,
  NavSection,
  PlayerSettings,
  Playlist,
  StreamTelemetry,
} from './types/iptv';
import {
  BUILTIN_CHANNELS,
  BUILTIN_PLAYLIST,
  buildStarterEpg,
} from './utils/defaultPlaylists';
import { buildEpgIndex, getProgramsForChannel } from './utils/epgHelpers';
import {
  loadChannels,
  loadEpgPrograms,
  loadEpgSources,
  loadMultiViewSlots,
  loadPlaylists,
  loadSettings,
  loadStringList,
  saveChannels,
  saveEpgPrograms,
  saveEpgSources,
  saveMultiViewSlots,
  savePlaylists,
  saveSettings,
  saveStringList,
  STORAGE_KEYS,
} from './utils/storage';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  VideoPlayer,
  type AudioTrackOption,
  type QualityOption,
} from './components/VideoPlayer';
import { TiviMateOverlay } from './components/TiviMateOverlay';
import { FullScreenOsd } from './components/FullScreenOsd';
import { EpgGridView } from './components/EpgGridView';
import { MultiViewGrid } from './components/MultiViewGrid';
import { PlaylistManagerModal } from './components/PlaylistManagerModal';
import { SettingsAndApkModal } from './components/SettingsAndApkModal';

export default function App() {
  const isOnline = useOnlineStatus();

  const [ready, setReady] = useState(false);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [allChannels, setAllChannels] = useState<Channel[]>([]);
  const [epgPrograms, setEpgPrograms] = useState<EpgProgram[]>([]);
  const [epgSources, setEpgSources] = useState<EpgSource[]>([]);

  const [settings, setSettings] = useState<PlayerSettings>(() => loadSettings());
  const [favorites, setFavorites] = useState<string[]>(() =>
    loadStringList(STORAGE_KEYS.FAVORITES_KEY)
  );
  const [hiddenIds, setHiddenIds] = useState<string[]>(() =>
    loadStringList(STORAGE_KEYS.HIDDEN_KEY)
  );
  const [historyIds, setHistoryIds] = useState<string[]>(() =>
    loadStringList(STORAGE_KEYS.HISTORY_KEY)
  );
  const [reminders, setReminders] = useState<string[]>(() =>
    loadStringList(STORAGE_KEYS.REMINDERS_KEY)
  );
  const [multiViewSlots, setMultiViewSlots] = useState<MultiViewSlot[]>(() =>
    loadMultiViewSlots()
  );

  const [activeChannelId, setActiveChannelId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.LAST_CHANNEL_KEY);
    } catch {
      return null;
    }
  });

  // UI Navigation State
  const [overlayVisible, setOverlayVisible] = useState(true);
  const [activeNav, setActiveNav] = useState<NavSection>('tv');
  const [focusCol, setFocusCol] = useState<FocusColumn>('channels');
  const [selectedGroup, setSelectedGroup] = useState('All Channels');
  const [focusedChannelIndex, setFocusedChannelIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [unlockedGroups, setUnlockedGroups] = useState<string[]>([]);

  // Sub-views / Modals
  const [showEpgGrid, setShowEpgGrid] = useState(false);
  const [showMultiView, setShowMultiView] = useState(false);
  const [showPlaylistModal, setShowPlaylistModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<'player' | 'parental' | 'apk'>('player');

  // Fullscreen OSD & Stream Track State
  const [osdVisible, setOsdVisible] = useState(true);
  const osdTimerRef = useRef<number | null>(null);
  const [qualities, setQualities] = useState<QualityOption[]>([]);
  const [selectedQuality, setSelectedQuality] = useState(-1);
  const [audioTracks, setAudioTracks] = useState<AudioTrackOption[]>([]);
  const [selectedAudioTrack, setSelectedAudioTrack] = useState(-1);
  const [telemetry, setTelemetry] = useState<StreamTelemetry>({
    width: 0,
    height: 0,
    levelLabel: 'Auto',
    isLive: true,
    buffering: false,
    usingProxy: false,
    error: null,
  });

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Load IndexedDB state on boot
  useEffect(() => {
    let mounted = true;
    (async () => {
      const [storedPlaylists, storedChannels, storedEpg, storedEpgSources] =
        await Promise.all([
          loadPlaylists(),
          loadChannels(),
          loadEpgPrograms(),
          loadEpgSources(),
        ]);

      if (!mounted) return;

      if (!storedPlaylists || storedPlaylists.length === 0 || !storedChannels) {
        const starterEpg = buildStarterEpg();
        setPlaylists([BUILTIN_PLAYLIST]);
        setAllChannels(BUILTIN_CHANNELS);
        setEpgPrograms(starterEpg);
        setEpgSources([]);
        setActiveChannelId((prev) => prev || BUILTIN_CHANNELS[0].id);
        await Promise.all([
          savePlaylists([BUILTIN_PLAYLIST]),
          saveChannels(BUILTIN_CHANNELS),
          saveEpgPrograms(starterEpg),
          saveEpgSources([]),
        ]);
      } else {
        setPlaylists(storedPlaylists);
        setAllChannels(storedChannels);
        setEpgPrograms(storedEpg && storedEpg.length > 0 ? storedEpg : buildStarterEpg());
        setEpgSources(storedEpgSources || []);
        setActiveChannelId((prev) => {
          if (prev && storedChannels.some((c) => c.id === prev)) return prev;
          return storedChannels[0]?.id ?? null;
        });
      }
      setReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Clock tick every 15 seconds
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, []);

  // Sleep Timer countdown
  useEffect(() => {
    if (!settings.sleepTimerMinutes) return;
    const ms = settings.sleepTimerMinutes * 60 * 1000;
    const timer = window.setTimeout(() => {
      setSettings((prev) => {
        const next = { ...prev, muted: true, sleepTimerMinutes: null };
        saveSettings(next);
        return next;
      });
      setToastMsg('Sleep timer finished — audio muted.');
    }, ms);
    return () => window.clearTimeout(timer);
  }, [settings.sleepTimerMinutes]);

  // Auto-clear toast
  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 4000);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Enabled channels filtered by enabled playlists
  const enabledChannels = useMemo(() => {
    const enabledSet = new Set(playlists.filter((p) => p.enabled).map((p) => p.id));
    return allChannels.filter((ch) => enabledSet.has(ch.playlistId));
  }, [playlists, allChannels]);

  const visibleChannels = useMemo(() => {
    const hiddenSet = new Set(hiddenIds);
    return enabledChannels.filter((c) => !hiddenSet.has(c.id));
  }, [enabledChannels, hiddenIds]);

  const activeChannel = useMemo(
    () => enabledChannels.find((c) => c.id === activeChannelId) || visibleChannels[0] || null,
    [enabledChannels, visibleChannels, activeChannelId]
  );

  const epgIndex = useMemo(() => buildEpgIndex(epgPrograms), [epgPrograms]);
  const activeEpg = useMemo(
    () => getProgramsForChannel(activeChannel, epgIndex, nowMs),
    [activeChannel, epgIndex, nowMs]
  );

  const allGroupNames = useMemo(() => {
    const set = new Set<string>();
    for (const ch of visibleChannels) set.add(ch.group);
    return Array.from(set).sort();
  }, [visibleChannels]);

  const hiddenChannels = useMemo(() => {
    const hiddenSet = new Set(hiddenIds);
    return enabledChannels.filter((c) => hiddenSet.has(c.id));
  }, [enabledChannels, hiddenIds]);

  // OSD auto-hide helper
  const bumpOsd = useCallback(() => {
    setOsdVisible(true);
    if (osdTimerRef.current) window.clearTimeout(osdTimerRef.current);
    osdTimerRef.current = window.setTimeout(() => {
      setOsdVisible(false);
    }, settings.autoHideControlsMs);
  }, [settings.autoHideControlsMs]);

  useEffect(() => {
    if (!overlayVisible && !showEpgGrid && !showMultiView) {
      bumpOsd();
    }
    return () => {
      if (osdTimerRef.current) window.clearTimeout(osdTimerRef.current);
    };
  }, [overlayVisible, showEpgGrid, showMultiView, bumpOsd]);

  const handlePlayChannel = useCallback((channel: Channel) => {
    setActiveChannelId(channel.id);
    setSelectedQuality(-1);
    setSelectedAudioTrack(-1);
    try {
      localStorage.setItem(STORAGE_KEYS.LAST_CHANNEL_KEY, channel.id);
    } catch {
      // ignore
    }
    setHistoryIds((prev) => {
      const next = [channel.id, ...prev.filter((id) => id !== channel.id)].slice(0, 40);
      saveStringList(STORAGE_KEYS.HISTORY_KEY, next);
      return next;
    });
    bumpOsd();
  }, [bumpOsd]);

  const zapChannel = useCallback(
    (delta: number) => {
      if (visibleChannels.length === 0) return;
      const currentIdx = visibleChannels.findIndex((c) => c.id === activeChannel?.id);
      const start = currentIdx === -1 ? 0 : currentIdx;
      const nextIdx = (start + delta + visibleChannels.length) % visibleChannels.length;
      handlePlayChannel(visibleChannels[nextIdx]);
    },
    [visibleChannels, activeChannel?.id, handlePlayChannel]
  );

  // TiviMate D-Pad / TV Remote Keyboard Navigation
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        if (e.key === 'Escape') target.blur();
        return;
      }

      if (showPlaylistModal || showSettingsModal) {
        if (e.key === 'Escape') {
          setShowPlaylistModal(false);
          setShowSettingsModal(false);
        }
        return;
      }

      if (showEpgGrid || showMultiView) {
        if (e.key === 'Escape' || e.key === 'Backspace') {
          e.preventDefault();
          setShowEpgGrid(false);
          setShowMultiView(false);
        }
        return;
      }

      if (e.key === 'PageUp') {
        e.preventDefault();
        zapChannel(-1);
        return;
      }
      if (e.key === 'PageDown') {
        e.preventDefault();
        zapChannel(1);
        return;
      }

      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault();
        setOverlayVisible((v) => !v);
        return;
      }

      if (!overlayVisible) {
        if (e.key === 'ArrowLeft' || e.key === 'Enter') {
          e.preventDefault();
          setOverlayVisible(true);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          zapChannel(-1);
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          zapChannel(1);
        }
        return;
      }

      // Overlay open navigation
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setFocusCol((c) => (c === 'channels' ? 'groups' : 'nav'));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setFocusCol((c) => (c === 'nav' ? 'groups' : 'channels'));
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedChannelIndex((i) => Math.min(visibleChannels.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedChannelIndex((i) => Math.max(0, i - 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    overlayVisible,
    showEpgGrid,
    showMultiView,
    showPlaylistModal,
    showSettingsModal,
    visibleChannels.length,
    zapChannel,
  ]);

  // Navigation handler for Left Rail
  const handleSelectNav = (nav: NavSection) => {
    setActiveNav(nav);
    if (nav === 'guide') {
      setShowEpgGrid(true);
    } else if (nav === 'multiview') {
      setShowMultiView(true);
    } else if (nav === 'playlists') {
      setShowPlaylistModal(true);
    } else if (nav === 'apk') {
      setSettingsInitialTab('apk');
      setShowSettingsModal(true);
    } else if (nav === 'settings') {
      setSettingsInitialTab('player');
      setShowSettingsModal(true);
    } else if (nav === 'favorites') {
      setSelectedGroup('Favorites');
    } else if (nav === 'movies') {
      setSelectedGroup('VOD & Movies');
    } else if (nav === 'tv') {
      if (selectedGroup === 'Favorites' || selectedGroup === 'VOD & Movies') {
        setSelectedGroup('All Channels');
      }
    }
  };

  // Playlist & EPG Mutations
  const handleAddPlaylist = async (playlist: Playlist, newChannels: Channel[]) => {
    const nextPlaylists = [...playlists, playlist];
    const nextChannels = [...allChannels, ...newChannels];
    setPlaylists(nextPlaylists);
    setAllChannels(nextChannels);
    await Promise.all([savePlaylists(nextPlaylists), saveChannels(nextChannels)]);
    if (!activeChannelId && newChannels[0]) {
      handlePlayChannel(newChannels[0]);
    }
  };

  const handleUpdatePlaylist = async (updated: Playlist, replacedChannels?: Channel[]) => {
    const nextPlaylists = playlists.map((p) => (p.id === updated.id ? updated : p));
    setPlaylists(nextPlaylists);
    await savePlaylists(nextPlaylists);

    if (replacedChannels) {
      const nextChannels = [
        ...allChannels.filter((c) => c.playlistId !== updated.id),
        ...replacedChannels,
      ];
      setAllChannels(nextChannels);
      await saveChannels(nextChannels);
    } else {
      // Propagate useProxy setting update to channels of this playlist
      const nextChannels = allChannels.map((c) =>
        c.playlistId === updated.id ? { ...c, useProxy: updated.useProxy } : c
      );
      setAllChannels(nextChannels);
      await saveChannels(nextChannels);
    }
  };

  const handleDeletePlaylist = async (playlistId: string) => {
    const nextPlaylists = playlists.filter((p) => p.id !== playlistId);
    const nextChannels = allChannels.filter((c) => c.playlistId !== playlistId);
    setPlaylists(nextPlaylists);
    setAllChannels(nextChannels);
    await Promise.all([savePlaylists(nextPlaylists), saveChannels(nextChannels)]);
  };

  const handleAddEpgSource = async (source: EpgSource, programs: EpgProgram[]) => {
    const nextSources = [...epgSources, source];
    const nextPrograms = [...epgPrograms, ...programs];
    setEpgSources(nextSources);
    setEpgPrograms(nextPrograms);
    await Promise.all([saveEpgSources(nextSources), saveEpgPrograms(nextPrograms)]);
  };

  const handleDeleteEpgSource = async (sourceId: string) => {
    const nextSources = epgSources.filter((s) => s.id !== sourceId);
    setEpgSources(nextSources);
    await saveEpgSources(nextSources);
  };

  const handleToggleFavorite = (channelId: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(channelId);
      const next = exists ? prev.filter((id) => id !== channelId) : [...prev, channelId];
      saveStringList(STORAGE_KEYS.FAVORITES_KEY, next);
      return next;
    });
  };

  const handleHideChannel = (channelId: string) => {
    setHiddenIds((prev) => {
      const next = prev.includes(channelId) ? prev : [...prev, channelId];
      saveStringList(STORAGE_KEYS.HIDDEN_KEY, next);
      return next;
    });
  };

  const handleUnhideChannel = (channelId: string) => {
    setHiddenIds((prev) => {
      const next = prev.filter((id) => id !== channelId);
      saveStringList(STORAGE_KEYS.HIDDEN_KEY, next);
      return next;
    });
  };

  const handleToggleChannelProxy = async (channelId: string, explicit?: boolean) => {
    const nextChannels = allChannels.map((c) =>
      c.id === channelId
        ? { ...c, useProxy: explicit !== undefined ? explicit : !c.useProxy }
        : c
    );
    setAllChannels(nextChannels);
    await saveChannels(nextChannels);
  };

  const handleUpdateSettings = (patch: Partial<PlayerSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  };

  const handleToggleReminder = (programId: string) => {
    setReminders((prev) => {
      const exists = prev.includes(programId);
      const next = exists ? prev.filter((id) => id !== programId) : [...prev, programId];
      saveStringList(STORAGE_KEYS.REMINDERS_KEY, next);
      setToastMsg(exists ? 'Reminder removed.' : 'Program reminder saved.');
      return next;
    });
  };

  const handleSendToMultiView = (channelId: string) => {
    setMultiViewSlots((prev) => {
      const next = [...prev];
      const emptyIdx = next.findIndex((s) => !s.channelId);
      const targetIdx = emptyIdx !== -1 ? emptyIdx : 0;
      next[targetIdx] = { slotIndex: targetIdx, channelId };
      saveMultiViewSlots(next);
      return next;
    });
    setShowMultiView(true);
  };

  const handleUpdateMultiViewSlot = (slotIndex: number, channelId: string | null) => {
    setMultiViewSlots((prev) => {
      const next = prev.map((s) => (s.slotIndex === slotIndex ? { ...s, channelId } : s));
      saveMultiViewSlots(next);
      return next;
    });
  };

  if (!ready) {
    return (
      <div className="h-screen w-screen bg-[#090D15] flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-300 text-sm">
          <span className="w-5 h-5 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
          <span className="font-display">Loading TiviStream…</span>
        </div>
      </div>
    );
  }

  return (
    <main
      onMouseMove={() => {
        if (!overlayVisible) bumpOsd();
      }}
      onClick={() => {
        if (!overlayVisible) bumpOsd();
      }}
      className="relative h-screen w-screen overflow-hidden bg-black select-none"
    >
      {/* Background Fullscreen Video Player */}
      <VideoPlayer
        channel={showMultiView ? null : activeChannel}
        volume={settings.volume}
        muted={settings.muted}
        aspectMode={settings.aspectMode}
        defaultProxy={settings.defaultProxy}
        selectedQuality={selectedQuality}
        selectedAudioTrack={selectedAudioTrack}
        onTelemetryChange={setTelemetry}
        onQualitiesLoaded={setQualities}
        onAudioTracksLoaded={setAudioTracks}
        onToggleProxyForChannel={handleToggleChannelProxy}
      />

      {/* Fullscreen OSD Banner */}
      {!overlayVisible && !showEpgGrid && !showMultiView && (
        <FullScreenOsd
          visible={osdVisible}
          channel={activeChannel}
          currentProgram={activeEpg.current}
          nextProgram={activeEpg.next}
          progressPct={activeEpg.progressPct}
          nowMs={nowMs}
          settings={settings}
          telemetry={telemetry}
          isFavorite={activeChannel ? favorites.includes(activeChannel.id) : false}
          qualities={qualities}
          selectedQuality={selectedQuality}
          onSelectQuality={setSelectedQuality}
          audioTracks={audioTracks}
          selectedAudioTrack={selectedAudioTrack}
          onSelectAudioTrack={setSelectedAudioTrack}
          onOpenGuidePanel={() => setOverlayVisible(true)}
          onOpenEpgGrid={() => setShowEpgGrid(true)}
          onOpenMultiView={() => setShowMultiView(true)}
          onPrevChannel={() => zapChannel(-1)}
          onNextChannel={() => zapChannel(1)}
          onToggleFavorite={() => activeChannel && handleToggleFavorite(activeChannel.id)}
          onToggleMute={() => handleUpdateSettings({ muted: !settings.muted })}
          onVolumeChange={(v) => handleUpdateSettings({ volume: v, muted: v === 0 })}
          onCycleAspect={(mode: AspectMode) => handleUpdateSettings({ aspectMode: mode })}
        />
      )}

      {/* TiviMate 3-Column Overlay */}
      <TiviMateOverlay
        visible={overlayVisible && !showEpgGrid && !showMultiView}
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        focusCol={focusCol}
        onFocusColChange={setFocusCol}
        channels={enabledChannels}
        activeChannel={activeChannel}
        favorites={favorites}
        historyIds={historyIds}
        hiddenIds={hiddenIds}
        selectedGroup={selectedGroup}
        onSelectGroup={setSelectedGroup}
        focusedChannelIndex={focusedChannelIndex}
        onFocusedChannelIndexChange={setFocusedChannelIndex}
        onPlayChannel={handlePlayChannel}
        onCloseOverlay={() => setOverlayVisible(false)}
        onToggleFavorite={handleToggleFavorite}
        onHideChannel={handleHideChannel}
        onToggleChannelProxy={(id) => handleToggleChannelProxy(id)}
        onSendToMultiView={handleSendToMultiView}
        epgIndex={epgIndex}
        nowMs={nowMs}
        settings={settings}
        telemetry={telemetry}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
        unlockedGroups={unlockedGroups}
        onUnlockGroup={(g) => setUnlockedGroups((prev) => [...prev, g])}
      />

      {/* Fullscreen Horizontal EPG TV Guide */}
      {showEpgGrid && (
        <EpgGridView
          channels={visibleChannels}
          activeChannel={activeChannel}
          epgIndex={epgIndex}
          nowMs={nowMs}
          settings={settings}
          reminders={reminders}
          onToggleReminder={handleToggleReminder}
          onTuneChannel={handlePlayChannel}
          onClose={() => {
            setShowEpgGrid(false);
            setActiveNav('tv');
          }}
        />
      )}

      {/* Multi-View Split Screen */}
      {showMultiView && (
        <MultiViewGrid
          slots={multiViewSlots}
          channels={visibleChannels}
          settings={settings}
          onUpdateSlot={handleUpdateMultiViewSlot}
          onMaximizeChannel={handlePlayChannel}
          onClose={() => {
            setShowMultiView(false);
            setActiveNav('tv');
          }}
        />
      )}

      {/* Playlists & XMLTV Manager */}
      {showPlaylistModal && (
        <PlaylistManagerModal
          playlists={playlists}
          epgSources={epgSources}
          onAddPlaylist={handleAddPlaylist}
          onUpdatePlaylist={handleUpdatePlaylist}
          onDeletePlaylist={handleDeletePlaylist}
          onAddEpgSource={handleAddEpgSource}
          onDeleteEpgSource={handleDeleteEpgSource}
          onClose={() => {
            setShowPlaylistModal(false);
            setActiveNav('tv');
          }}
        />
      )}

      {/* Settings & Install / APK */}
      {showSettingsModal && (
        <SettingsAndApkModal
          initialTab={settingsInitialTab}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          groups={allGroupNames}
          hiddenChannels={hiddenChannels}
          onUnhideChannel={handleUnhideChannel}
          onClose={() => {
            setShowSettingsModal(false);
            setActiveNav('tv');
          }}
        />
      )}

      {/* Offline Status Banner */}
      {!isOnline && (
        <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-medium text-slate-950 shadow-lg">
          <WifiOff className="w-4 h-4" />
          <span>Offline — Cached playlists available</span>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2 rounded-lg bg-[#111827] border border-sky-500/40 px-4 py-2.5 text-xs font-medium text-slate-100 shadow-2xl">
          <Bell className="w-3.5 h-3.5 text-sky-400" />
          <span>{toastMsg}</span>
        </div>
      )}
    </main>
  );
}
