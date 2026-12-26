import React, { useRef, useState } from 'react';
import {
  GripHorizontal,
  Minus,
  Plus,
  X,
  Play,
  Square,
  Volume2,
  Mic,
  MicOff,
  Music,
} from 'lucide-react';
import { EffectsConfig, SourceMixerConfig, SoundPad } from '../../audio/sonicSyncTypes.ts';

interface FloatingOverlayPanelProps {
  visible: boolean;
  isRunning: boolean;
  modeShort: string;
  mixer: SourceMixerConfig;
  effects: EffectsConfig;
  quickPads: SoundPad[];
  onClose: () => void;
  onToggleRun: () => void;
  onToggleMusicPlay: () => void;
  isMusicPlaying: boolean;
  onUpdateMixer: (patch: Partial<SourceMixerConfig>) => void;
  onUpdateEffects: (patch: Partial<EffectsConfig>) => void;
  onTriggerPad: (pad: SoundPad) => void;
  onApplyImoMode: () => void;
}

export const FloatingOverlayPanel: React.FC<FloatingOverlayPanelProps> = ({
  visible,
  isRunning,
  modeShort,
  mixer,
  effects,
  quickPads,
  onClose,
  onToggleRun,
  onToggleMusicPlay,
  isMusicPlaying,
  onUpdateMixer,
  onUpdateEffects,
  onTriggerPad,
  onApplyImoMode,
}) => {
  const [pos, setPos] = useState({ x: 24, y: 88 });
  const [minimized, setMinimized] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  if (!visible) return null;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPos({
      x: Math.max(8, Math.min(window.innerWidth - 280, dragRef.current.origX + dx)),
      y: Math.max(8, Math.min(window.innerHeight - 64, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div
      style={{ transform: `translate3d(${pos.x}px, ${pos.y}px, 0)` }}
      className="fixed top-0 left-0 z-50 w-[292px] rounded-xl bg-[#111318]/95 backdrop-blur-md border border-[#2A3140] shadow-[0_18px_50px_rgba(0,0,0,0.65)] text-[#F1F5F9]"
    >
      {/* Drag Handle Header */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#232732] cursor-grab active:cursor-grabbing select-none"
      >
        <div className="flex items-center gap-2 min-w-0">
          <GripHorizontal className="w-4 h-4 text-[#64748B] shrink-0" />
          <span className="text-xs font-semibold tracking-tight truncate">
            SonicSync · {modeShort}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={() => setMinimized((v) => !v)}
            className="p-1 rounded hover:bg-[#1E232E] text-[#94A3B8] hover:text-white transition-colors"
            aria-label={minimized ? 'Expand floating panel' : 'Minimize floating panel'}
          >
            {minimized ? <Plus className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-[#1E232E] text-[#94A3B8] hover:text-[#EF4444] transition-colors"
            aria-label="Close floating panel"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!minimized && (
        <div className="p-3.5 space-y-3.5">
          {/* Primary Transport */}
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={onToggleRun}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                isRunning
                  ? 'bg-[#EF4444]/15 text-[#F87171] hover:bg-[#EF4444]/25'
                  : 'bg-[#3B82F6] text-white hover:bg-[#2563EB]'
              }`}
            >
              {isRunning ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isRunning ? 'Stop' : 'Start'}</span>
            </button>

            <button
              onClick={onToggleMusicPlay}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                isMusicPlaying
                  ? 'bg-[#10B981]/20 text-[#34D399]'
                  : 'bg-[#171A21] text-[#CBD5E1] hover:bg-[#1F242E]'
              }`}
            >
              <Music className="w-3.5 h-3.5" />
              <span>{isMusicPlaying ? 'Pause' : 'Music'}</span>
            </button>

            <button
              onClick={onApplyImoMode}
              className="py-2 rounded-lg text-xs font-medium bg-[#171A21] text-[#93C5FD] hover:bg-[#1F242E] transition-colors whitespace-nowrap"
            >
              IMO Mode
            </button>
          </div>

          {/* Master Volume */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="flex items-center gap-1.5 text-[#94A3B8]">
                <Volume2 className="w-3.5 h-3.5" />
                Master volume
              </span>
              <span className="font-mono text-[#E2E8F0]">
                {Math.round(mixer.masterVolume * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1.5}
              step={0.01}
              value={mixer.masterVolume}
              onChange={(e) => onUpdateMixer({ masterVolume: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-[#1F242E] rounded-lg cursor-pointer"
            />
          </div>

          {/* Source Mute Switch */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => onUpdateMixer({ micMuted: !mixer.micMuted })}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                mixer.micMuted
                  ? 'bg-[#EF4444]/15 text-[#F87171]'
                  : 'bg-[#171A21] text-[#E2E8F0] hover:bg-[#1F242E]'
              }`}
            >
              {mixer.micMuted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              <span>{mixer.micMuted ? 'Mic Muted' : 'Mic Live'}</span>
            </button>
            <button
              onClick={() => onUpdateMixer({ musicMuted: !mixer.musicMuted })}
              className={`py-1.5 rounded-lg text-xs font-medium transition-colors ${
                mixer.musicMuted
                  ? 'bg-[#EF4444]/15 text-[#F87171]'
                  : 'bg-[#171A21] text-[#E2E8F0] hover:bg-[#1F242E]'
              }`}
            >
              {mixer.musicMuted ? 'Music Muted' : 'Music Live'}
            </button>
          </div>

          {/* Effect Toggles */}
          <div className="space-y-1.5">
            <div className="text-[11px] text-[#94A3B8]">Quick effects</div>
            <div className="grid grid-cols-4 gap-1.5">
              {(
                [
                  { label: 'Gate', key: 'gateEnabled' },
                  { label: 'Echo', key: 'echoEnabled' },
                  { label: 'Reverb', key: 'reverbEnabled' },
                  { label: 'Robot', key: 'robotEnabled' },
                ] as const
              ).map((item) => (
                <button
                  key={item.key}
                  onClick={() => onUpdateEffects({ [item.key]: !effects[item.key] })}
                  className={`py-1.5 rounded-md text-[11px] font-medium transition-colors ${
                    effects[item.key]
                      ? 'bg-[#3B82F6] text-white'
                      : 'bg-[#171A21] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Soundboard */}
          <div className="space-y-1.5">
            <div className="text-[11px] text-[#94A3B8]">Quick soundboard</div>
            <div className="grid grid-cols-2 gap-1.5">
              {quickPads.slice(0, 4).map((pad) => (
                <button
                  key={pad.id}
                  onClick={() => onTriggerPad(pad)}
                  className="py-1.5 px-2.5 rounded-md bg-[#171A21] hover:bg-[#232938] text-[11px] text-[#E2E8F0] text-left truncate transition-colors"
                >
                  {pad.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
