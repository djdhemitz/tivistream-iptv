import React, { useState } from 'react';
import { LayoutGrid, Maximize2, Plus, Volume2, VolumeX, X } from 'lucide-react';
import type { Channel, MultiViewSlot, PlayerSettings } from '../types/iptv';
import { VideoPlayer } from './VideoPlayer';

interface MultiViewGridProps {
  slots: MultiViewSlot[];
  channels: Channel[];
  settings: PlayerSettings;
  onUpdateSlot: (slotIndex: number, channelId: string | null) => void;
  onMaximizeChannel: (channel: Channel) => void;
  onClose: () => void;
}

export const MultiViewGrid: React.FC<MultiViewGridProps> = ({
  slots,
  channels,
  settings,
  onUpdateSlot,
  onMaximizeChannel,
  onClose,
}) => {
  const [layoutMode, setLayoutMode] = useState<'2x2' | '1x2'>('2x2');
  const [activeAudioSlot, setActiveAudioSlot] = useState<number>(0);
  const [pickingSlot, setPickingSlot] = useState<number | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');

  const visibleSlots = layoutMode === '1x2' ? slots.slice(0, 2) : slots.slice(0, 4);

  const filteredPickerChannels = channels.filter((c) => {
    if (!pickerSearch.trim()) return true;
    const q = pickerSearch.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.group.toLowerCase().includes(q);
  });

  return (
    <div className="fixed inset-0 z-40 bg-[#05070C] flex flex-col">
      {/* Top Toolbar */}
      <header className="h-14 px-5 border-b border-slate-800/80 bg-[#090D15] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <LayoutGrid className="w-5 h-5 text-sky-400" />
          <h2 className="font-display text-base font-semibold text-white">
            Multi-View
          </h2>
          <span className="text-xs text-slate-400 hidden sm:inline">
            Click any screen to focus audio
          </span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
            <button
              type="button"
              onClick={() => setLayoutMode('1x2')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                layoutMode === '1x2'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              2 Screens
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('2x2')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                layoutMode === '2x2'
                  ? 'bg-sky-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              4 Screens
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
            Exit Multi-View
          </button>
        </div>
      </header>

      {/* Grid Canvas */}
      <div
        className={`flex-1 grid gap-1.5 p-1.5 bg-black min-h-0 ${
          layoutMode === '1x2'
            ? 'grid-cols-1 md:grid-cols-2 grid-rows-2 md:grid-rows-1'
            : 'grid-cols-1 sm:grid-cols-2 grid-rows-4 sm:grid-rows-2'
        }`}
      >
        {visibleSlots.map((slot) => {
          const channel = channels.find((c) => c.id === slot.channelId) || null;
          const isAudioFocused = activeAudioSlot === slot.slotIndex;

          return (
            <div
              key={slot.slotIndex}
              onClick={() => setActiveAudioSlot(slot.slotIndex)}
              className={`relative rounded-lg overflow-hidden border transition-colors cursor-pointer bg-[#090D15] ${
                isAudioFocused
                  ? 'border-sky-400 ring-1 ring-sky-400/50'
                  : 'border-slate-800 hover:border-slate-700'
              }`}
            >
              {channel ? (
                <VideoPlayer
                  channel={channel}
                  volume={settings.volume}
                  muted={settings.muted || !isAudioFocused}
                  aspectMode="contain"
                  defaultProxy={settings.defaultProxy}
                  selectedQuality={-1}
                  selectedAudioTrack={-1}
                  compact
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPickingSlot(slot.slotIndex);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-sky-400" />
                    Assign Screen {slot.slotIndex + 1}
                  </button>
                </div>
              )}

              {/* Slot Corner Overlay */}
              <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-2 pointer-events-none">
                <div className="px-2.5 py-1 rounded-md bg-black/75 border border-white/10 text-xs text-slate-100 flex items-center gap-1.5 max-w-[65%] pointer-events-auto">
                  {isAudioFocused ? (
                    <Volume2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span className="truncate">
                    {channel ? channel.name : `Screen ${slot.slotIndex + 1}`}
                  </span>
                </div>

                <div className="flex items-center gap-1 pointer-events-auto">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPickingSlot(slot.slotIndex);
                    }}
                    className="px-2.5 py-1 rounded-md bg-black/75 hover:bg-slate-800 border border-white/10 text-xs text-slate-200 cursor-pointer"
                  >
                    Change
                  </button>
                  {channel && (
                    <>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onMaximizeChannel(channel);
                          onClose();
                        }}
                        className="p-1.5 rounded-md bg-black/75 hover:bg-slate-800 border border-white/10 text-slate-200 cursor-pointer"
                        title="Fullscreen this channel"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onUpdateSlot(slot.slotIndex, null);
                        }}
                        className="p-1.5 rounded-md bg-black/75 hover:bg-rose-950 border border-white/10 text-slate-300 hover:text-rose-300 cursor-pointer"
                        title="Clear slot"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Channel Picker Modal */}
      {pickingSlot !== null && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#101624] border border-slate-800 flex flex-col max-h-[80vh]">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white">
                Select Channel for Screen {pickingSlot + 1}
              </h3>
              <button
                type="button"
                onClick={() => setPickingSlot(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 border-b border-slate-800">
              <input
                type="text"
                autoFocus
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Filter channels…"
                className="w-full h-10 px-3 rounded-lg bg-[#090D15] border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-400"
              />
            </div>
            <div className="flex-1 overflow-y-auto tivi-scroll p-2 space-y-1">
              {filteredPickerChannels.slice(0, 120).map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    onUpdateSlot(pickingSlot, ch.id);
                    setActiveAudioSlot(pickingSlot);
                    setPickingSlot(null);
                    setPickerSearch('');
                  }}
                  className="w-full px-3 py-2.5 rounded-lg hover:bg-slate-800 text-left flex items-center justify-between gap-3 cursor-pointer"
                >
                  <span className="text-sm text-slate-100 truncate">{ch.name}</span>
                  <span className="text-xs text-slate-400 shrink-0">{ch.group}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
