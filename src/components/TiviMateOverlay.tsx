import React, { useMemo, useState } from 'react';
import {
  CalendarRange,
  ChevronRight,
  EyeOff,
  Film,
  LayoutGrid,
  ListPlus,
  Lock,
  Maximize2,
  MoreVertical,
  Play,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Star,
  Tv,
  X,
} from 'lucide-react';
import type {
  Channel,
  EpgProgram,
  FocusColumn,
  NavSection,
  PlayerSettings,
  StreamTelemetry,
} from '../types/iptv';
import { formatTime, getProgramsForChannel } from '../utils/epgHelpers';
import { ChannelLogo } from './ChannelLogo';

interface TiviMateOverlayProps {
  visible: boolean;
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  focusCol: FocusColumn;
  onFocusColChange: (col: FocusColumn) => void;
  channels: Channel[];
  activeChannel: Channel | null;
  favorites: string[];
  historyIds: string[];
  hiddenIds: string[];
  selectedGroup: string;
  onSelectGroup: (group: string) => void;
  focusedChannelIndex: number;
  onFocusedChannelIndexChange: (idx: number) => void;
  onPlayChannel: (channel: Channel) => void;
  onCloseOverlay: () => void;
  onToggleFavorite: (channelId: string) => void;
  onHideChannel: (channelId: string) => void;
  onToggleChannelProxy: (channelId: string) => void;
  onSendToMultiView: (channelId: string) => void;
  epgIndex: Map<string, EpgProgram[]>;
  nowMs: number;
  settings: PlayerSettings;
  telemetry: StreamTelemetry;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  unlockedGroups: string[];
  onUnlockGroup: (group: string) => void;
}

export const TiviMateOverlay: React.FC<TiviMateOverlayProps> = ({
  visible,
  activeNav,
  onSelectNav,
  focusCol,
  onFocusColChange,
  channels,
  activeChannel,
  favorites,
  historyIds,
  hiddenIds,
  selectedGroup,
  onSelectGroup,
  focusedChannelIndex,
  onFocusedChannelIndexChange,
  onPlayChannel,
  onCloseOverlay,
  onToggleFavorite,
  onHideChannel,
  onToggleChannelProxy,
  onSendToMultiView,
  epgIndex,
  nowMs,
  settings,
  telemetry,
  searchQuery,
  onSearchQueryChange,
  unlockedGroups,
  onUnlockGroup,
}) => {
  const [menuChannelId, setMenuChannelId] = useState<string | null>(null);
  const [pinPromptGroup, setPinPromptGroup] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);

  const visibleChannels = useMemo(() => {
    const hiddenSet = new Set(hiddenIds);
    return channels.filter((ch) => !hiddenSet.has(ch.id));
  }, [channels, hiddenIds]);

  const groups = useMemo(() => {
    const counts = new Map<string, number>();
    let vodCount = 0;
    for (const ch of visibleChannels) {
      if (ch.isVod) vodCount += 1;
      counts.set(ch.group, (counts.get(ch.group) || 0) + 1);
    }
    const baseGroups = [
      { name: 'All Channels', count: visibleChannels.length },
      {
        name: 'Favorites',
        count: visibleChannels.filter((c) => favorites.includes(c.id)).length,
      },
      {
        name: 'Recent',
        count: historyIds.filter((id) => visibleChannels.some((c) => c.id === id)).length,
      },
    ];
    if (vodCount > 0) {
      baseGroups.push({ name: 'VOD & Movies', count: vodCount });
    }

    const dynamic = Array.from(counts.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));

    return [...baseGroups, ...dynamic];
  }, [visibleChannels, favorites, historyIds]);

  const filteredChannels = useMemo(() => {
    let list = visibleChannels;

    if (activeNav === 'favorites' || selectedGroup === 'Favorites') {
      const favSet = new Set(favorites);
      list = list.filter((c) => favSet.has(c.id));
    } else if (activeNav === 'movies' || selectedGroup === 'VOD & Movies') {
      list = list.filter((c) => c.isVod);
    } else if (selectedGroup === 'Recent') {
      const byId = new Map(list.map((c) => [c.id, c]));
      list = historyIds.map((id) => byId.get(id)).filter((c): c is Channel => Boolean(c));
    } else if (selectedGroup !== 'All Channels') {
      list = list.filter((c) => c.group === selectedGroup);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.group.toLowerCase().includes(q) ||
          String(c.number).includes(q)
      );
    }

    return list;
  }, [visibleChannels, activeNav, selectedGroup, favorites, historyIds, searchQuery]);

  if (!visible) return null;

  const focusedChannel = filteredChannels[focusedChannelIndex] || activeChannel || filteredChannels[0] || null;
  const focusedEpg = getProgramsForChannel(focusedChannel, epgIndex, nowMs);

  const navItems: Array<{ id: NavSection; label: string; icon: React.ReactNode }> = [
    { id: 'search', label: 'Search', icon: <Search className="w-5 h-5" /> },
    { id: 'favorites', label: 'Favorites', icon: <Star className="w-5 h-5" /> },
    { id: 'tv', label: 'TV', icon: <Tv className="w-5 h-5" /> },
    { id: 'guide', label: 'TV Guide', icon: <CalendarRange className="w-5 h-5" /> },
    { id: 'movies', label: 'Movies', icon: <Film className="w-5 h-5" /> },
    { id: 'multiview', label: 'Multi-View', icon: <LayoutGrid className="w-5 h-5" /> },
    { id: 'playlists', label: 'Playlists', icon: <ListPlus className="w-5 h-5" /> },
    { id: 'apk', label: 'Get APK', icon: <Smartphone className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
  ];

  const handleGroupClick = (groupName: string) => {
    const isLocked =
      settings.lockedGroups.includes(groupName) && !unlockedGroups.includes(groupName);
    if (isLocked) {
      setPinPromptGroup(groupName);
      setPinInput('');
      setPinError(false);
      return;
    }
    onSelectGroup(groupName);
    onFocusColChange('channels');
    onFocusedChannelIndexChange(0);
  };

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === settings.parentalPin && pinPromptGroup) {
      onUnlockGroup(pinPromptGroup);
      onSelectGroup(pinPromptGroup);
      setPinPromptGroup(null);
      onFocusColChange('channels');
    } else {
      setPinError(true);
    }
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col lg:flex-row bg-gradient-to-r from-[#070B12]/98 via-[#0A101B]/92 to-[#090D15]/55 backdrop-blur-sm">
      {/* Left Navigation Rail (Classic TiviMate Sidebar) */}
      <aside
        className={`shrink-0 bg-[#080C14]/95 border-b lg:border-b-0 lg:border-r border-slate-800/80 flex lg:flex-col justify-between transition-all duration-150 ${
          focusCol === 'nav' ? 'lg:w-48' : 'lg:w-[70px]'
        }`}
      >
        <div className="flex lg:flex-col items-center lg:items-stretch overflow-x-auto lg:overflow-y-auto tivi-scroll px-2 py-2 lg:py-4 gap-1">
          <button
            type="button"
            onClick={onCloseOverlay}
            title="Watch Fullscreen (Esc)"
            className="hidden lg:flex items-center gap-3 px-3 py-2.5 mb-2 rounded-lg text-slate-300 hover:bg-slate-800/70 hover:text-white transition-colors cursor-pointer"
          >
            <Maximize2 className="w-5 h-5 text-sky-400 shrink-0" />
            {focusCol === 'nav' && (
              <span className="font-display font-semibold text-sm whitespace-nowrap">
                TiviStream
              </span>
            )}
          </button>

          {navItems.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectNav(item.id);
                  if (item.id === 'tv' || item.id === 'favorites' || item.id === 'movies') {
                    onFocusColChange('groups');
                  }
                }}
                onMouseEnter={() => onFocusColChange('nav')}
                className={`min-h-[44px] flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className={`${focusCol === 'nav' ? 'inline' : 'lg:hidden'} text-xs lg:text-sm`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>

        <div className="hidden lg:flex flex-col items-center px-3 py-4 border-t border-slate-800/70 text-xs text-slate-400 font-mono-tabular">
          <span>{formatTime(nowMs, settings.clockFormat)}</span>
        </div>
      </aside>

      {/* Column 1: Groups / Categories */}
      <section
        onMouseEnter={() => onFocusColChange('groups')}
        className="w-full lg:w-[235px] shrink-0 bg-[#0B111C]/92 border-b lg:border-b-0 lg:border-r border-slate-800/75 flex flex-col max-h-[160px] lg:max-h-full"
      >
        <div className="px-4 py-3 border-b border-slate-800/70 flex items-center justify-between">
          <h2 className="font-display text-xs font-semibold tracking-wide text-slate-400">
            Categories
          </h2>
          <span className="font-mono-tabular text-xs text-slate-500">{groups.length}</span>
        </div>
        <div className="flex lg:flex-col overflow-x-auto lg:overflow-y-auto tivi-scroll p-2 gap-1">
          {groups.map((grp) => {
            const isSelected = selectedGroup === grp.name;
            const isLocked =
              settings.lockedGroups.includes(grp.name) && !unlockedGroups.includes(grp.name);
            return (
              <button
                key={grp.name}
                type="button"
                onClick={() => handleGroupClick(grp.name)}
                className={`min-h-[40px] flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left text-sm transition-colors shrink-0 lg:shrink cursor-pointer ${
                  isSelected
                    ? focusCol === 'groups'
                      ? 'bg-sky-500 text-slate-950 font-semibold'
                      : 'bg-slate-800/90 text-sky-300 border border-sky-500/35 font-medium'
                    : 'text-slate-300 hover:bg-slate-800/55 border border-transparent'
                }`}
              >
                <span className="truncate flex items-center gap-1.5">
                  {isLocked && <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                  <span className="truncate">{grp.name}</span>
                </span>
                <span
                  className={`font-mono-tabular text-xs shrink-0 ${
                    isSelected && focusCol === 'groups' ? 'text-slate-900' : 'text-slate-500'
                  }`}
                >
                  {grp.count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Column 2: Channel List */}
      <section
        onMouseEnter={() => onFocusColChange('channels')}
        className="w-full lg:w-[390px] xl:w-[430px] shrink-0 bg-[#0D1422]/90 border-r border-slate-800/75 flex flex-col flex-1 lg:flex-initial min-h-0"
      >
        {/* Search & Filter Header */}
        <div className="px-3.5 py-2.5 border-b border-slate-800/70 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder={`Search in ${selectedGroup}…`}
              className="w-full h-10 pl-9 pr-8 rounded-lg bg-[#090D15] border border-slate-800 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onCloseOverlay}
            className="lg:hidden min-h-[40px] px-3 rounded-lg bg-slate-800 text-slate-200 text-xs font-medium whitespace-nowrap cursor-pointer"
          >
            Player
          </button>
        </div>

        {/* Channel Rows */}
        <div className="flex-1 overflow-y-auto tivi-scroll p-2 space-y-1">
          {filteredChannels.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 py-12">
              <Tv className="w-9 h-9 text-slate-600 mb-3" />
              <p className="font-display font-medium text-sm text-slate-300">
                No channels found
              </p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Try another category or import an M3U / Xtream playlist from Playlists.
              </p>
              <button
                type="button"
                onClick={() => onSelectNav('playlists')}
                className="mt-4 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-medium text-xs transition-colors cursor-pointer"
              >
                Add Playlist
              </button>
            </div>
          ) : (
            filteredChannels.map((ch, idx) => {
              const isPlaying = activeChannel?.id === ch.id;
              const isFocused = idx === focusedChannelIndex && focusCol === 'channels';
              const isFav = favorites.includes(ch.id);
              const epg = getProgramsForChannel(ch, epgIndex, nowMs);

              return (
                <div key={ch.id} className="relative">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      onFocusedChannelIndexChange(idx);
                      onPlayChannel(ch);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onFocusedChannelIndexChange(idx);
                        onPlayChannel(ch);
                      }
                    }}
                    className={`group min-h-[58px] flex items-center gap-3 px-3 py-2 rounded-lg transition-colors cursor-pointer select-none ${
                      isFocused
                        ? 'bg-sky-500/20 border border-sky-400/70'
                        : isPlaying
                          ? 'bg-slate-800/85 border border-sky-500/35'
                          : 'hover:bg-slate-800/50 border border-transparent'
                    }`}
                  >
                    {settings.showChannelNumbers && (
                      <span className="w-9 text-right font-mono-tabular text-xs text-slate-500 shrink-0">
                        {String(ch.number).padStart(3, '0')}
                      </span>
                    )}

                    <ChannelLogo src={ch.logo} name={ch.name} size="md" />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-display text-sm font-medium truncate ${
                            isPlaying ? 'text-sky-300' : 'text-slate-100'
                          }`}
                        >
                          {ch.name}
                        </span>
                        {isFav && (
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                        )}
                      </div>

                      <div className="text-xs text-slate-400 truncate mt-0.5">
                        {epg.current ? epg.current.title : ch.group}
                      </div>

                      {epg.current && (
                        <div className="mt-1.5 h-[2px] w-full bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-sky-400 transition-all duration-300"
                            style={{ width: `${epg.progressPct}%` }}
                          />
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(ch.id);
                        }}
                        className="p-2 rounded-md text-slate-400 hover:text-amber-400 hover:bg-slate-700/50 cursor-pointer"
                        aria-label={isFav ? 'Remove favorite' : 'Add favorite'}
                      >
                        <Star
                          className={`w-4 h-4 ${isFav ? 'text-amber-400 fill-amber-400' : ''}`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuChannelId(menuChannelId === ch.id ? null : ch.id);
                        }}
                        className="p-2 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-700/50 cursor-pointer"
                        aria-label="Channel options"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Channel Context Dropdown */}
                  {menuChannelId === ch.id && (
                    <div className="absolute right-2 top-14 z-50 w-52 rounded-xl bg-[#111827] border border-slate-700/80 shadow-2xl py-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          onPlayChannel(ch);
                          setMenuChannelId(null);
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5 text-sky-400" />
                        Watch Channel
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSendToMultiView(ch.id);
                          setMenuChannelId(null);
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                      >
                        <LayoutGrid className="w-3.5 h-3.5 text-sky-400" />
                        Add to Multi-View
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onToggleChannelProxy(ch.id);
                          setMenuChannelId(null);
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-slate-200 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                        {ch.useProxy ? 'Disable Stream Proxy' : 'Force Stream Proxy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onHideChannel(ch.id);
                          setMenuChannelId(null);
                        }}
                        className="w-full px-3.5 py-2.5 text-left text-rose-300 hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        Hide Channel
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Right Column: Live Background Viewport + Program Details OSD */}
      <section className="hidden lg:flex flex-1 flex-col justify-between p-6 xl:p-8 pointer-events-none">
        <div className="flex items-start justify-end pointer-events-auto">
          <button
            type="button"
            onClick={onCloseOverlay}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0D1422]/85 hover:bg-slate-800 border border-slate-700/70 text-xs font-medium text-slate-200 transition-colors cursor-pointer"
          >
            <span>Fullscreen Player</span>
            <ChevronRight className="w-4 h-4 text-sky-400" />
          </button>
        </div>

        {focusedChannel && (
          <div className="pointer-events-auto max-w-2xl rounded-2xl bg-[#0A0F1A]/88 border border-slate-800/85 backdrop-blur-md p-6">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <ChannelLogo src={focusedChannel.logo} name={focusedChannel.name} size="lg" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-400 font-mono-tabular">
                    <span>CH {String(focusedChannel.number).padStart(3, '0')}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-sans text-sky-400">{focusedChannel.group}</span>
                    {telemetry.width > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          {telemetry.width}×{telemetry.height}
                        </span>
                      </>
                    )}
                    {telemetry.bitrateKbps && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{telemetry.bitrateKbps} kbps</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-xl font-semibold text-white truncate mt-0.5">
                    {focusedChannel.name}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onPlayChannel(focusedChannel);
                  onCloseOverlay();
                }}
                className="shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-slate-950" />
                Watch Now
              </button>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-800/80">
              {focusedEpg.current ? (
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-display text-base font-medium text-slate-100 truncate">
                      {focusedEpg.current.title}
                    </span>
                    <span className="font-mono-tabular text-xs text-sky-300 shrink-0">
                      {formatTime(focusedEpg.current.start, settings.clockFormat)} –{' '}
                      {formatTime(focusedEpg.current.end, settings.clockFormat)}
                    </span>
                  </div>
                  <div className="mt-2 h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-sky-400"
                      style={{ width: `${focusedEpg.progressPct}%` }}
                    />
                  </div>
                  {focusedEpg.current.description && (
                    <p className="mt-2.5 text-sm text-slate-400 line-clamp-2 leading-relaxed">
                      {focusedEpg.current.description}
                    </p>
                  )}
                  {focusedEpg.next && (
                    <div className="mt-3 flex items-center gap-2 text-xs text-slate-400">
                      <span className="text-slate-500">Up next:</span>
                      <span className="font-mono-tabular text-slate-300">
                        {formatTime(focusedEpg.next.start, settings.clockFormat)}
                      </span>
                      <span className="text-slate-300 truncate">{focusedEpg.next.title}</span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-slate-400">
                  No program guide loaded for this channel. Add an XMLTV EPG source in Playlists to view schedules.
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Parental PIN Prompt Modal */}
      {pinPromptGroup && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            onSubmit={handlePinSubmit}
            className="w-full max-w-xs rounded-2xl bg-[#111726] border border-slate-800 p-6"
          >
            <h3 className="font-display text-base font-semibold text-white">
              Locked Category
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Enter your 4-digit PIN to unlock {pinPromptGroup}.
            </p>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(false);
              }}
              placeholder="PIN (default 0000)"
              className="mt-4 w-full h-11 px-3 rounded-lg bg-[#090D15] border border-slate-700 text-center font-mono-tabular text-lg tracking-widest text-white focus:outline-none focus:border-sky-400"
            />
            {pinError && (
              <p className="text-xs text-rose-400 mt-2">Incorrect PIN. Try again.</p>
            )}
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setPinPromptGroup(null)}
                className="flex-1 py-2.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-lg bg-sky-500 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                Unlock
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
