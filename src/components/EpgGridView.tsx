import React, { useMemo, useState } from 'react';
import { Bell, CalendarRange, Play, X } from 'lucide-react';
import type { Channel, EpgProgram, PlayerSettings } from '../types/iptv';
import { formatTime } from '../utils/epgHelpers';
import { ChannelLogo } from './ChannelLogo';

interface EpgGridViewProps {
  channels: Channel[];
  activeChannel: Channel | null;
  epgIndex: Map<string, EpgProgram[]>;
  nowMs: number;
  settings: PlayerSettings;
  reminders: string[];
  onToggleReminder: (programId: string) => void;
  onTuneChannel: (channel: Channel) => void;
  onClose: () => void;
}

const PIXELS_PER_MINUTE = 4.2;
const SLOT_MINUTES = 30;

export const EpgGridView: React.FC<EpgGridViewProps> = ({
  channels,
  activeChannel,
  epgIndex,
  nowMs,
  settings,
  reminders,
  onToggleReminder,
  onTuneChannel,
  onClose,
}) => {
  const [selectedProgram, setSelectedProgram] = useState<{
    program: EpgProgram;
    channel: Channel;
  } | null>(null);

  // Align window start to previous 30-min boundary - 30 min
  const windowStart = useMemo(() => {
    const slotMs = SLOT_MINUTES * 60 * 1000;
    return Math.floor(nowMs / slotMs) * slotMs - slotMs;
  }, [Math.floor(nowMs / (15 * 60 * 1000))]);

  const totalHours = 5;
  const windowEnd = windowStart + totalHours * 3600 * 1000;
  const totalWidth = totalHours * 60 * PIXELS_PER_MINUTE;

  const timeSlots = useMemo(() => {
    const slots: number[] = [];
    for (let t = windowStart; t < windowEnd; t += SLOT_MINUTES * 60 * 1000) {
      slots.push(t);
    }
    return slots;
  }, [windowStart, windowEnd]);

  const nowOffsetPx = Math.max(
    0,
    Math.min(totalWidth, ((nowMs - windowStart) / 60000) * PIXELS_PER_MINUTE)
  );

  // Render first 80 channels in the EPG grid for smooth 60fps scrolling
  const visibleRows = channels.slice(0, 80);

  return (
    <div className="fixed inset-0 z-40 bg-[#080C14]/96 backdrop-blur-md flex flex-col">
      {/* Top Header */}
      <header className="h-14 px-5 border-b border-slate-800/80 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <CalendarRange className="w-5 h-5 text-sky-400" />
          <h2 className="font-display text-base font-semibold text-white">
            TV Guide
          </h2>
          <span className="text-xs text-slate-400 font-mono-tabular">
            {visibleRows.length} channels
          </span>
        </div>

        <div className="flex items-center gap-4">
          <span className="font-mono-tabular text-sm text-sky-300">
            {formatTime(nowMs, settings.clockFormat)}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
            Close Guide
          </button>
        </div>
      </header>

      {/* EPG Scrollable Grid */}
      <div className="flex-1 overflow-auto tivi-scroll relative">
        <div style={{ minWidth: `${240 + totalWidth}px` }}>
          {/* Sticky Timeline Header */}
          <div className="sticky top-0 z-20 flex bg-[#0B111C] border-b border-slate-800">
            <div className="sticky left-0 z-30 w-60 shrink-0 px-4 py-3 bg-[#0B111C] border-r border-slate-800 text-xs font-medium text-slate-400">
              Channel
            </div>
            <div className="relative flex" style={{ width: `${totalWidth}px` }}>
              {timeSlots.map((slotMs) => (
                <div
                  key={slotMs}
                  style={{ width: `${SLOT_MINUTES * PIXELS_PER_MINUTE}px` }}
                  className="shrink-0 px-3 py-3 border-r border-slate-800/60 font-mono-tabular text-xs text-slate-300"
                >
                  {formatTime(slotMs, settings.clockFormat)}
                </div>
              ))}
              {/* Now Indicator Top Dot */}
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-sky-400 z-20 pointer-events-none"
                style={{ left: `${nowOffsetPx}px` }}
              />
            </div>
          </div>

          {/* Channel Rows */}
          <div className="divide-y divide-slate-800/60">
            {visibleRows.map((ch) => {
              const keys = [ch.tvgId, ch.tvgName, ch.name, ch.id].filter(
                (k): k is string => Boolean(k)
              );
              let progs: EpgProgram[] = [];
              for (const k of keys) {
                const found = epgIndex.get(k.toLowerCase());
                if (found && found.length > 0) {
                  progs = found.filter(
                    (p) => p.end > windowStart && p.start < windowEnd
                  );
                  break;
                }
              }
              const isPlaying = activeChannel?.id === ch.id;

              return (
                <div key={ch.id} className="flex h-16">
                  {/* Sticky Channel Label */}
                  <button
                    type="button"
                    onClick={() => {
                      onTuneChannel(ch);
                      onClose();
                    }}
                    className={`sticky left-0 z-10 w-60 shrink-0 px-3 flex items-center gap-2.5 border-r border-slate-800 text-left transition-colors cursor-pointer ${
                      isPlaying
                        ? 'bg-[#121D30] text-sky-300'
                        : 'bg-[#090D15] hover:bg-[#111726] text-slate-200'
                    }`}
                  >
                    <span className="font-mono-tabular text-xs text-slate-500 w-7 text-right shrink-0">
                      {ch.number}
                    </span>
                    <ChannelLogo src={ch.logo} name={ch.name} size="sm" />
                    <span className="text-xs font-medium truncate">{ch.name}</span>
                  </button>

                  {/* Timeline Program Cells */}
                  <div
                    className="relative bg-[#0A0E17]"
                    style={{ width: `${totalWidth}px` }}
                  >
                    {/* Vertical Now Cursor */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-sky-400/50 z-10 pointer-events-none"
                      style={{ left: `${nowOffsetPx}px` }}
                    />

                    {progs.length === 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          onTuneChannel(ch);
                          onClose();
                        }}
                        className="w-full h-full px-4 flex items-center text-xs text-slate-500 hover:bg-slate-800/30 text-left cursor-pointer"
                      >
                        No EPG data · Click to watch {ch.name}
                      </button>
                    ) : (
                      progs.map((prog) => {
                        const clampedStart = Math.max(windowStart, prog.start);
                        const clampedEnd = Math.min(windowEnd, prog.end);
                        const leftPx =
                          ((clampedStart - windowStart) / 60000) * PIXELS_PER_MINUTE;
                        const widthPx = Math.max(
                          48,
                          ((clampedEnd - clampedStart) / 60000) * PIXELS_PER_MINUTE
                        );
                        const isLiveNow = prog.start <= nowMs && prog.end > nowMs;
                        const isSelected = selectedProgram?.program.id === prog.id;
                        const hasReminder = reminders.includes(prog.id);

                        return (
                          <button
                            key={prog.id}
                            type="button"
                            onClick={() => setSelectedProgram({ program: prog, channel: ch })}
                            style={{ left: `${leftPx}px`, width: `${widthPx - 2}px` }}
                            className={`absolute top-1 bottom-1 px-2.5 rounded-md border text-left overflow-hidden flex flex-col justify-center transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-sky-500/25 border-sky-400 text-white'
                                : isLiveNow
                                  ? 'bg-[#142033] border-sky-500/40 text-slate-100 hover:bg-[#192840]'
                                  : 'bg-[#0F1522] border-slate-800 text-slate-300 hover:bg-slate-800/70'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-medium truncate">
                                {prog.title}
                              </span>
                              {hasReminder && (
                                <Bell className="w-3 h-3 text-amber-400 shrink-0" />
                              )}
                            </div>
                            <span className="font-mono-tabular text-[11px] text-slate-400 truncate">
                              {formatTime(prog.start, settings.clockFormat)} –{' '}
                              {formatTime(prog.end, settings.clockFormat)}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Selected Program Inspector */}
      {selectedProgram && (
        <div className="border-t border-slate-800 bg-[#0B111C] px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="text-sky-400 font-medium">{selectedProgram.channel.name}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {formatTime(selectedProgram.program.start, settings.clockFormat)} –{' '}
                {formatTime(selectedProgram.program.end, settings.clockFormat)}
              </span>
            </div>
            <h3 className="font-display text-base font-semibold text-white truncate mt-0.5">
              {selectedProgram.program.title}
            </h3>
            {selectedProgram.program.description && (
              <p className="text-xs text-slate-400 mt-1 line-clamp-2 max-w-3xl">
                {selectedProgram.program.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onToggleReminder(selectedProgram.program.id)}
              className={`min-h-[40px] px-3.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                reminders.includes(selectedProgram.program.id)
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                  : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
              }`}
            >
              <Bell className="w-3.5 h-3.5" />
              {reminders.includes(selectedProgram.program.id) ? 'Reminder Set' : 'Set Reminder'}
            </button>
            <button
              type="button"
              onClick={() => {
                onTuneChannel(selectedProgram.channel);
                onClose();
              }}
              className="min-h-[40px] px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-slate-950" />
              Watch Channel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
