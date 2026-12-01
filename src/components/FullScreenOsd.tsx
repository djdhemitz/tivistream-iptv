import React, { useState } from 'react';
import {
  CalendarRange,
  ChevronDown,
  ChevronUp,
  Download,
  LayoutGrid,
  List,
  Maximize,
  SlidersHorizontal,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type {
  AspectMode,
  Channel,
  EpgProgram,
  PlayerSettings,
  StreamTelemetry,
} from '../types/iptv';
import { formatTime } from '../utils/epgHelpers';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { ChannelLogo } from './ChannelLogo';
import type { AudioTrackOption, QualityOption } from './VideoPlayer';

interface FullScreenOsdProps {
  visible: boolean;
  channel: Channel | null;
  currentProgram: EpgProgram | null;
  nextProgram: EpgProgram | null;
  progressPct: number;
  nowMs: number;
  settings: PlayerSettings;
  telemetry: StreamTelemetry;
  isFavorite: boolean;
  qualities: QualityOption[];
  selectedQuality: number;
  onSelectQuality: (idx: number) => void;
  audioTracks: AudioTrackOption[];
  selectedAudioTrack: number;
  onSelectAudioTrack: (idx: number) => void;
  onOpenGuidePanel: () => void;
  onOpenEpgGrid: () => void;
  onOpenMultiView: () => void;
  onPrevChannel: () => void;
  onNextChannel: () => void;
  onToggleFavorite: () => void;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  onCycleAspect: (mode: AspectMode) => void;
}

export const FullScreenOsd: React.FC<FullScreenOsdProps> = ({
  visible,
  channel,
  currentProgram,
  nextProgram,
  progressPct,
  nowMs,
  settings,
  telemetry,
  isFavorite,
  qualities,
  selectedQuality,
  onSelectQuality,
  audioTracks,
  selectedAudioTrack,
  onSelectAudioTrack,
  onOpenGuidePanel,
  onOpenEpgGrid,
  onOpenMultiView,
  onPrevChannel,
  onNextChannel,
  onToggleFavorite,
  onToggleMute,
  onVolumeChange,
  onCycleAspect,
}) => {
  const [showTrackMenu, setShowTrackMenu] = useState(false);
  const { isInstallable, isInstalled, install } = usePWAInstall();

  if (!visible || !channel) return null;

  const aspectCycle: AspectMode[] = ['contain', 'cover', 'fill', '4:3'];
  const nextAspect =
    aspectCycle[(aspectCycle.indexOf(settings.aspectMode) + 1) % aspectCycle.length];

  const toggleNativeFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between">
      {/* Top Bar OSD */}
      <div className="p-4 sm:p-6 bg-gradient-to-b from-black/85 via-black/40 to-transparent flex items-center justify-between gap-4 pointer-events-auto">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenGuidePanel}
            className="min-h-[42px] px-4 rounded-lg bg-[#0D1422]/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-slate-100 inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <List className="w-4 h-4 text-sky-400" />
            Channels & Menu
          </button>
          <button
            type="button"
            onClick={onOpenEpgGrid}
            className="min-h-[42px] px-3.5 rounded-lg bg-[#0D1422]/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-slate-200 hidden sm:inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <CalendarRange className="w-4 h-4 text-sky-400" />
            TV Guide
          </button>
          <button
            type="button"
            onClick={onOpenMultiView}
            className="min-h-[42px] px-3.5 rounded-lg bg-[#0D1422]/90 hover:bg-slate-800 border border-slate-700/80 text-xs font-medium text-slate-200 hidden sm:inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <LayoutGrid className="w-4 h-4 text-sky-400" />
            Multi-View
          </button>
        </div>

        <div className="flex items-center gap-3">
          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="min-h-[40px] px-3.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Install App
            </button>
          )}
          <span className="font-mono-tabular text-sm font-medium text-slate-200 px-3 py-1.5 rounded-lg bg-black/55 border border-white/10">
            {formatTime(nowMs, settings.clockFormat)}
          </span>
        </div>
      </div>

      {/* Bottom TiviMate Info Banner */}
      <div className="p-4 sm:p-6 bg-gradient-to-t from-black/95 via-black/75 to-transparent pointer-events-auto">
        <div className="max-w-5xl mx-auto rounded-2xl bg-[#0B101B]/92 border border-slate-800/85 backdrop-blur-md p-4 sm:p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Channel & Program Info */}
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              {settings.showChannelNumbers && (
                <div className="font-mono-tabular text-2xl font-semibold text-sky-400 shrink-0 w-12 text-center">
                  {String(channel.number).padStart(3, '0')}
                </div>
              )}

              <ChannelLogo src={channel.logo} name={channel.name} size="lg" />

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <span className="text-sky-300 font-medium truncate">{channel.group}</span>
                  {telemetry.width > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">
                        {telemetry.width}×{telemetry.height}
                      </span>
                    </>
                  )}
                  {telemetry.bitrateKbps && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tabular">{telemetry.bitrateKbps} kbps</span>
                    </>
                  )}
                  {telemetry.usingProxy && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Proxy</span>
                    </>
                  )}
                </div>

                <h1 className="font-display text-lg sm:text-xl font-semibold text-white truncate">
                  {channel.name}
                </h1>

                {currentProgram ? (
                  <div className="mt-1">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="text-slate-200 font-medium truncate">
                        {currentProgram.title}
                      </span>
                      <span className="font-mono-tabular text-slate-400 shrink-0">
                        {formatTime(currentProgram.start, settings.clockFormat)} –{' '}
                        {formatTime(currentProgram.end, settings.clockFormat)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-400 transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                    {nextProgram && (
                      <p className="text-[11px] text-slate-400 mt-1 truncate">
                        Next: <span className="font-mono-tabular">{formatTime(nextProgram.start, settings.clockFormat)}</span> · {nextProgram.title}
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 mt-0.5">
                    {channel.isVod ? 'On-Demand Stream' : 'Live Broadcast'}
                  </p>
                )}
              </div>
            </div>

            {/* Playback & Zapping Controls */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0 relative">
              <button
                type="button"
                onClick={onPrevChannel}
                className="min-h-[42px] px-3 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                title="Previous Channel (PageDown)"
              >
                <ChevronDown className="w-4 h-4" />
                Ch-
              </button>
              <button
                type="button"
                onClick={onNextChannel}
                className="min-h-[42px] px-3 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                title="Next Channel (PageUp)"
              >
                <ChevronUp className="w-4 h-4" />
                Ch+
              </button>

              <button
                type="button"
                onClick={onToggleFavorite}
                className="min-h-[42px] min-w-[42px] rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
                title="Toggle Favorite"
              >
                <Star
                  className={`w-4 h-4 ${isFavorite ? 'text-amber-400 fill-amber-400' : ''}`}
                />
              </button>

              <div className="hidden sm:flex items-center gap-1.5 px-2.5 h-[42px] rounded-lg bg-slate-800/90">
                <button
                  type="button"
                  onClick={onToggleMute}
                  className="text-slate-200 hover:text-sky-300 cursor-pointer"
                  aria-label="Toggle mute"
                >
                  {settings.muted || settings.volume === 0 ? (
                    <VolumeX className="w-4 h-4" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.muted ? 0 : settings.volume}
                  onChange={(e) => onVolumeChange(Number(e.target.value))}
                  className="w-16 accent-sky-400 cursor-pointer"
                  aria-label="Volume"
                />
              </div>

              <button
                type="button"
                onClick={() => onCycleAspect(nextAspect)}
                className="min-h-[42px] px-3 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer whitespace-nowrap"
                title="Change Aspect Ratio"
              >
                {settings.aspectMode === 'contain'
                  ? 'Fit'
                  : settings.aspectMode === 'cover'
                    ? 'Zoom'
                    : settings.aspectMode}
              </button>

              {(qualities.length > 1 || audioTracks.length > 1) && (
                <button
                  type="button"
                  onClick={() => setShowTrackMenu((v) => !v)}
                  className="min-h-[42px] px-3 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400" />
                  Quality
                </button>
              )}

              <button
                type="button"
                onClick={toggleNativeFullscreen}
                className="min-h-[42px] min-w-[42px] rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
                title="Toggle Fullscreen"
              >
                <Maximize className="w-4 h-4" />
              </button>

              {/* Quality & Audio Popover */}
              {showTrackMenu && (
                <div className="absolute right-0 bottom-14 w-60 rounded-xl bg-[#111827] border border-slate-700 shadow-2xl p-3 space-y-3 z-50">
                  {qualities.length > 1 && (
                    <div>
                      <p className="text-[11px] font-semibold text-slate-400 mb-1.5">
                        Video Quality
                      </p>
                      <div className="space-y-1 max-h-36 overflow-y-auto tivi-scroll">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectQuality(-1);
                            setShowTrackMenu(false);
                          }}
                          className={`w-full px-2.5 py-1.5 rounded-md text-left text-xs cursor-pointer ${
                            selectedQuality === -1
                              ? 'bg-sky-500 text-slate-950 font-semibold'
                              : 'text-slate-200 hover:bg-slate-800'
                          }`}
                        >
                          Auto (Adaptive)
                        </button>
                        {qualities.map((q) => (
                          <button
                            key={q.index}
                            type="button"
                            onClick={() => {
                              onSelectQuality(q.index);
                              setShowTrackMenu(false);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-md text-left text-xs cursor-pointer ${
                              selectedQuality === q.index
                                ? 'bg-sky-500 text-slate-950 font-semibold'
                                : 'text-slate-200 hover:bg-slate-800'
                            }`}
                          >
                            {q.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {audioTracks.length > 1 && (
                    <div className="pt-2 border-t border-slate-800">
                      <p className="text-[11px] font-semibold text-slate-400 mb-1.5">
                        Audio Track
                      </p>
                      <div className="space-y-1">
                        {audioTracks.map((a) => (
                          <button
                            key={a.index}
                            type="button"
                            onClick={() => {
                              onSelectAudioTrack(a.index);
                              setShowTrackMenu(false);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-md text-left text-xs cursor-pointer ${
                              selectedAudioTrack === a.index
                                ? 'bg-sky-500 text-slate-950 font-semibold'
                                : 'text-slate-200 hover:bg-slate-800'
                            }`}
                          >
                            {a.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
