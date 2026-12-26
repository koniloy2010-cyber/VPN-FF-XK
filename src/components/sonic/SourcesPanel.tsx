import React, { useRef, useState } from 'react';
import { Mic, MicOff, Upload, Play, Pause, Trash2, Volume2 } from 'lucide-react';
import {
  SourceMixerConfig,
  SoundCategory,
  SoundPad,
  TrackItem,
} from '../../audio/sonicSyncTypes.ts';

interface SourcesPanelProps {
  isMicActive: boolean;
  mixer: SourceMixerConfig;
  tracks: TrackItem[];
  activeTrackId: string | null;
  isMusicPlaying: boolean;
  pads: SoundPad[];
  onToggleMic: () => void;
  onUpdateMixer: (patch: Partial<SourceMixerConfig>) => void;
  onAddFiles: (files: FileList) => void;
  onSelectTrack: (track: TrackItem) => void;
  onToggleMusicPlay: () => void;
  onRemoveTrack: (id: string) => void;
  onTriggerPad: (pad: SoundPad) => void;
}

export const SourcesPanel: React.FC<SourcesPanelProps> = ({
  isMicActive,
  mixer,
  tracks,
  activeTrackId,
  isMusicPlaying,
  pads,
  onToggleMic,
  onUpdateMixer,
  onAddFiles,
  onSelectTrack,
  onToggleMusicPlay,
  onRemoveTrack,
  onTriggerPad,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [category, setCategory] = useState<'All' | SoundCategory>('All');
  const visiblePads = category === 'All' ? pads : pads.filter((p) => p.category === category);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[#F1F5F9]">Add &amp; Mix Audio Sources</h2>
        <p className="text-sm text-[#94A3B8] mt-1">
          Combine your live microphone, local music files, and categorized soundboard pads into one output bus.
        </p>
      </div>

      {/* Device Microphone & Local Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
        <section className="rounded-xl bg-[#111318] border border-[#232732] p-5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-medium text-[#F1F5F9]">Device Microphone</h3>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Primary live vocal input fed through the voice DSP chain.
                </p>
              </div>
              <button
                onClick={onToggleMic}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  isMicActive
                    ? 'bg-[#EF4444]/15 text-[#F87171] hover:bg-[#EF4444]/25'
                    : 'bg-[#3B82F6] text-white hover:bg-[#2563EB]'
                }`}
              >
                {isMicActive ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                <span>{isMicActive ? 'Stop Mic' : 'Enable Mic'}</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#94A3B8]">Input gain</span>
                <span className="font-mono text-[#E2E8F0]">{Math.round(mixer.micVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={2}
                step={0.01}
                value={mixer.micVolume}
                onChange={(e) => onUpdateMixer({ micVolume: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-[#1F242E] rounded-lg cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#232732]">
            {(
              [
                { label: 'Echo cancel', key: 'echoCancellation' },
                { label: 'Noise supp.', key: 'noiseSuppression' },
                { label: 'Auto gain', key: 'autoGainControl' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                onClick={() => onUpdateMixer({ [opt.key]: !mixer[opt.key] })}
                className={`py-2 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  mixer[opt.key] ? 'bg-[#1D283D] text-[#93C5FD]' : 'bg-[#171A21] text-[#94A3B8]'
                }`}
              >
                {opt.label}: {mixer[opt.key] ? 'On' : 'Off'}
              </button>
            ))}
          </div>
        </section>

        {/* Local Audio File Deck */}
        <section className="rounded-xl bg-[#111318] border border-[#232732] p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="text-base font-medium text-[#F1F5F9]">Local Audio &amp; Music Deck</h3>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                Load MP3, WAV, OGG, or M4A tracks from your device into the mixer.
              </p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onAddFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#171A21] hover:bg-[#1F242E] text-[#F1F5F9] transition-colors whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Add Audio</span>
            </button>
          </div>

          <div className="flex items-center gap-3">
            <Volume2 className="w-4 h-4 text-[#94A3B8] shrink-0" />
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.01}
              value={mixer.musicVolume}
              onChange={(e) => onUpdateMixer({ musicVolume: parseFloat(e.target.value) })}
              className="flex-1 h-1.5 bg-[#1F242E] rounded-lg cursor-pointer"
            />
            <span className="font-mono text-xs text-[#E2E8F0] w-11 text-right">
              {Math.round(mixer.musicVolume * 100)}%
            </span>
            <button
              onClick={() => onUpdateMixer({ musicLoop: !mixer.musicLoop })}
              className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap ${
                mixer.musicLoop ? 'bg-[#1D283D] text-[#93C5FD]' : 'bg-[#171A21] text-[#94A3B8]'
              }`}
            >
              Loop
            </button>
          </div>

          {tracks.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center rounded-lg bg-[#0B0D12] py-8 px-4 text-center">
              <p className="text-sm text-[#CBD5E1]">No local tracks loaded yet</p>
              <p className="text-xs text-[#64748B] mt-1">Click Add Audio to cue background music or voice clips.</p>
            </div>
          ) : (
            <div className="divide-y divide-[#1E222B] max-h-44 overflow-y-auto">
              {tracks.map((track) => {
                const isActive = track.id === activeTrackId;
                return (
                  <div
                    key={track.id}
                    className="flex items-center justify-between gap-3 py-2.5"
                  >
                    <button
                      onClick={() => (isActive ? onToggleMusicPlay() : onSelectTrack(track))}
                      className="flex items-center gap-2.5 min-w-0 text-left flex-1"
                    >
                      <span className="w-7 h-7 rounded-md bg-[#171A21] flex items-center justify-center shrink-0 text-[#E2E8F0]">
                        {isActive && isMusicPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </span>
                      <span className="min-w-0">
                        <span className={`block text-xs font-medium truncate ${isActive ? 'text-[#93C5FD]' : 'text-[#E2E8F0]'}`}>
                          {track.name}
                        </span>
                        <span className="block text-[11px] text-[#64748B] font-mono">{track.sizeLabel}</span>
                      </span>
                    </button>
                    <button
                      onClick={() => onRemoveTrack(track.id)}
                      className="p-1.5 rounded hover:bg-[#1E232E] text-[#64748B] hover:text-[#EF4444]"
                      aria-label={`Remove ${track.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Categorized Soundboard */}
      <section className="rounded-xl bg-[#111318] border border-[#232732] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-medium text-[#F1F5F9]">Categorized Soundboard</h3>
            <p className="text-xs text-[#94A3B8]">
              12 live-synthesized studio cues routed directly into the master mix bus.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0D12]">
            {(['All', 'Reactions', 'Transitions', 'Alerts'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  category === cat ? 'bg-[#1D222D] text-[#F1F5F9]' : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {visiblePads.map((pad) => (
            <button
              key={pad.id}
              onClick={() => onTriggerPad(pad)}
              className="group rounded-lg bg-[#171A21] hover:bg-[#212733] active:scale-[0.98] p-3.5 text-left transition-all"
            >
              <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                <span>{pad.category}</span>
                <span className="font-mono">{pad.hotkey}</span>
              </div>
              <div className="text-sm font-medium text-[#F1F5F9] mt-1.5 group-hover:text-[#93C5FD] transition-colors">
                {pad.name}
              </div>
              <div className="text-[11px] font-mono text-[#64748B] mt-0.5">{pad.durationLabel}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
