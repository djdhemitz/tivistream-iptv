import React, { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { AlertTriangle, RefreshCw, ShieldCheck } from 'lucide-react';
import type { AspectMode, Channel, StreamTelemetry } from '../types/iptv';
import { isNativeCapacitorApp } from '../utils/platform';
import idleBackdrop from '../assets/images/idle_cinema_backdrop_1794641470422.jpg';

export interface QualityOption {
  index: number; // -1 for Auto
  label: string;
  height: number;
  bitrate: number;
}

export interface AudioTrackOption {
  index: number;
  label: string;
}

interface VideoPlayerProps {
  channel: Channel | null;
  volume: number;
  muted: boolean;
  aspectMode: AspectMode;
  defaultProxy: boolean;
  selectedQuality: number;
  selectedAudioTrack: number;
  onTelemetryChange?: (telemetry: StreamTelemetry) => void;
  onQualitiesLoaded?: (qualities: QualityOption[]) => void;
  onAudioTracksLoaded?: (tracks: AudioTrackOption[]) => void;
  onToggleProxyForChannel?: (channelId: string, useProxy: boolean) => void;
  compact?: boolean;
}

const BACKDROP_URL = idleBackdrop;

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  channel,
  volume,
  muted,
  aspectMode,
  defaultProxy,
  selectedQuality,
  selectedAudioTrack,
  onTelemetryChange,
  onQualitiesLoaded,
  onAudioTracksLoaded,
  onToggleProxyForChannel,
  compact = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [useProxyOverride, setUseProxyOverride] = useState<boolean | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [telemetry, setTelemetry] = useState<StreamTelemetry>({
    width: 0,
    height: 0,
    levelLabel: 'Auto',
    isLive: true,
    buffering: false,
    usingProxy: false,
    error: null,
  });

  const isNative = isNativeCapacitorApp();
  const effectiveUseProxy = isNative
    ? false
    : useProxyOverride !== null
      ? useProxyOverride
      : Boolean(channel?.useProxy ?? defaultProxy);

  useEffect(() => {
    setUseProxyOverride(null);
  }, [channel?.id]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.volume = Math.min(1, Math.max(0, volume));
    video.muted = muted;
  }, [volume, muted]);

  useEffect(() => {
    if (hlsRef.current) {
      hlsRef.current.currentLevel = selectedQuality;
    }
  }, [selectedQuality]);

  useEffect(() => {
    if (hlsRef.current && selectedAudioTrack >= 0) {
      hlsRef.current.audioTrack = selectedAudioTrack;
    }
  }, [selectedAudioTrack]);

  useEffect(() => {
    onTelemetryChange?.(telemetry);
  }, [telemetry, onTelemetryChange]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !channel) {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
      return;
    }

    let cancelled = false;
    const uaParam = channel.userAgent ? `&ua=${encodeURIComponent(channel.userAgent)}` : '';
    const playbackUrl = effectiveUseProxy
      ? `/api/proxy?url=${encodeURIComponent(channel.url)}&rewrite=1${uaParam}`
      : channel.url;

    const updateState = (patch: Partial<StreamTelemetry>) => {
      if (cancelled) return;
      setTelemetry((prev) => ({ ...prev, ...patch }));
    };

    updateState({
      width: 0,
      height: 0,
      bitrateKbps: undefined,
      levelLabel: 'Auto',
      buffering: true,
      usingProxy: effectiveUseProxy,
      error: null,
      isLive: !channel.isVod,
    });
    onQualitiesLoaded?.([]);
    onAudioTracksLoaded?.([]);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isDirectMp4 =
      /\.(mp4|webm|mkv|mov)(\?.*)?$/i.test(channel.url) && !channel.url.includes('.m3u8');

    const handleLoadedMetadata = () => {
      updateState({
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
        buffering: false,
        isLive: !Number.isFinite(video.duration) || video.duration === Infinity,
      });
    };

    const handlePlaying = () => {
      updateState({
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
        buffering: false,
        error: null,
      });
    };

    const handleWaiting = () => {
      updateState({ buffering: true });
    };

    const handleVideoError = () => {
      if (cancelled) return;
      if (!effectiveUseProxy) {
        // Automatic fallback to CORS/Stream Proxy on first direct playback failure
        setUseProxyOverride(true);
        return;
      }
      updateState({
        buffering: false,
        error: 'Stream unavailable or incompatible codec in browser.',
      });
    };

    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('playing', handlePlaying);
    video.addEventListener('waiting', handleWaiting);
    video.addEventListener('error', handleVideoError);

    if (!isDirectMp4 && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
        maxBufferLength: 30,
      });
      hlsRef.current = hls;

      hls.loadSource(playbackUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_event, data) => {
        if (cancelled) return;
        const qualities: QualityOption[] = data.levels.map((lvl, idx) => ({
          index: idx,
          height: lvl.height || 0,
          bitrate: lvl.bitrate || 0,
          label: lvl.height
            ? `${lvl.height}p`
            : `${Math.round((lvl.bitrate || 0) / 1000)} kbps`,
        }));
        onQualitiesLoaded?.(qualities);

        const audioTracks: AudioTrackOption[] = (hls.audioTracks || []).map((t, idx) => ({
          index: idx,
          label: t.name || t.lang || `Audio ${idx + 1}`,
        }));
        onAudioTracksLoaded?.(audioTracks);

        video.play().catch(() => {
          // Browser autoplay policy fallback: wait for user gesture or play muted
        });
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_event, data) => {
        const level = hls.levels[data.level];
        if (!level) return;
        updateState({
          width: level.width || video.videoWidth || 0,
          height: level.height || video.videoHeight || 0,
          bitrateKbps: level.bitrate ? Math.round(level.bitrate / 1000) : undefined,
          levelLabel: level.height ? `${level.height}p` : 'SD',
        });
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (cancelled || !data.fatal) return;
        if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
          if (!effectiveUseProxy) {
            hls.destroy();
            setUseProxyOverride(true);
            return;
          }
          hls.startLoad();
        } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
          hls.recoverMediaError();
        } else {
          updateState({
            buffering: false,
            error: `Playback error (${data.details})`,
          });
        }
      });
    } else {
      video.src = playbackUrl;
      video.play().catch(() => {
        // Autoplay restriction handled silently
      });
    }

    return () => {
      cancelled = true;
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('playing', handlePlaying);
      video.removeEventListener('waiting', handleWaiting);
      video.removeEventListener('error', handleVideoError);
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [channel?.id, channel?.url, effectiveUseProxy, reloadNonce]);

  const objectFitClass =
    aspectMode === 'cover'
      ? 'object-cover w-full h-full'
      : aspectMode === 'fill'
        ? 'object-fill w-full h-full'
        : aspectMode === '4:3'
          ? 'object-contain h-full aspect-[4/3] mx-auto'
          : 'object-contain w-full h-full';

  if (!channel) {
    return (
      <div className="relative w-full h-full bg-[#070A11] overflow-hidden flex items-center justify-center">
        <img
          src={BACKDROP_URL}
          alt="Broadcast Studio Backdrop"
          className="w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#090D15] via-[#090D15]/40 to-transparent" />
        <div className="relative z-10 text-center px-6">
          <p className="font-display text-lg font-semibold text-slate-200">
            Select a channel from the TV Guide
          </p>
          <p className="text-sm text-slate-400 mt-1">
            Press Arrow keys or click any channel to start live playback.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-black overflow-hidden flex items-center justify-center">
      <video
        ref={videoRef}
        playsInline
        controls={false}
        className={objectFitClass}
      />

      {telemetry.buffering && !telemetry.error && (
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center bg-black/30">
          <div className="flex items-center gap-3 px-4 py-2.5 rounded-lg bg-[#0E1420]/90 border border-slate-700/70 text-slate-200 text-sm">
            <span className="w-4 h-4 rounded-full border-2 border-sky-400 border-t-transparent animate-spin" />
            <span>{compact ? 'Buffering…' : `Connecting ${channel.name}…`}</span>
          </div>
        </div>
      )}

      {telemetry.error && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#090D15]/92 p-4">
          <img
            src={BACKDROP_URL}
            alt="Stream offline backdrop"
            className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none"
          />
          <div className="relative z-10 max-w-md w-full rounded-xl bg-[#111726]/95 border border-slate-800 p-5 text-center">
            <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto mb-2.5" />
            <h3 className="font-display font-semibold text-base text-slate-100">
              {channel.name}
            </h3>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              {telemetry.error}
            </p>
            {!compact && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-medium text-xs transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry Stream
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const nextProxy = !effectiveUseProxy;
                    setUseProxyOverride(nextProxy);
                    onToggleProxyForChannel?.(channel.id, nextProxy);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-medium text-xs transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-sky-400" />
                  {effectiveUseProxy ? 'Try Direct Mode' : 'Route via Proxy'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
