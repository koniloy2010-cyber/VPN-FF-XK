import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  Square,
  Mic,
  MicOff,
  Download,
  Layers,
  AlertTriangle,
  Headphones,
  CheckCircle2,
} from 'lucide-react';
import { sonicSyncEngine } from './audio/sonicSyncEngine.ts';
import {
  BUILT_IN_PROFILES,
  IMO_OPTIMIZED_PROFILE,
  SOUND_PADS,
} from './audio/sonicSyncPresets.ts';
import {
  EffectsConfig,
  EngineTelemetry,
  LogLevel,
  OperatingMode,
  RoutingLogEntry,
  SourceMixerConfig,
  SoundPad,
  StudioProfile,
  TrackItem,
} from './audio/sonicSyncTypes.ts';
import { LiveWaveformCanvas } from './components/sonic/LiveWaveformCanvas.tsx';
import { FloatingOverlayPanel } from './components/sonic/FloatingOverlayPanel.tsx';
import { EffectsRack } from './components/sonic/EffectsRack.tsx';
import { SourcesPanel } from './components/sonic/SourcesPanel.tsx';
import {
  DiagnosticsView,
  ProfilesView,
} from './components/sonic/ProfilesAndDiagnostics.tsx';

type NavTab = 'studio' | 'sources' | 'effects' | 'profiles' | 'diagnostics';

const STORAGE_PROFILES_KEY = 'sonicsync_pro_imo_profiles_v1';

function detectInitialMode(): OperatingMode {
  const ua = navigator.userAgent;
  const match = ua.match(/Android\s+(\d+)/i);
  if (match) {
    const major = parseInt(match[1], 10);
    if (major >= 15) return 'non_root_15';
    return 'root_required_legacy';
  }
  return 'non_root_15';
}

function nowTime(): string {
  return new Date().toLocaleTimeString('en-GB', { hour12: false });
}

function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function loadProfiles(): StudioProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILES_KEY);
    if (!raw) return BUILT_IN_PROFILES;
    const custom = JSON.parse(raw) as StudioProfile[];
    return [...BUILT_IN_PROFILES, ...custom.filter((p) => !p.builtIn)];
  } catch {
    return BUILT_IN_PROFILES;
  }
}

export default function App() {
  const [tab, setTab] = useState<NavTab>('studio');
  const [mode, setMode] = useState<OperatingMode>(() => detectInitialMode());
  const [isRunning, setIsRunning] = useState(false);
  const [isMicActive, setIsMicActive] = useState(false);
  const [overlayVisible, setOverlayVisible] = useState(false);

  const [effects, setEffects] = useState<EffectsConfig>(() =>
    structuredClone(IMO_OPTIMIZED_PROFILE.effects)
  );
  const [mixer, setMixer] = useState<SourceMixerConfig>(() =>
    structuredClone(IMO_OPTIMIZED_PROFILE.mixer)
  );

  const [profiles, setProfiles] = useState<StudioProfile[]>(() => loadProfiles());
  const [activeProfileId, setActiveProfileId] = useState<string>(IMO_OPTIMIZED_PROFILE.id);

  const [tracks, setTracks] = useState<TrackItem[]>([]);
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [telemetry, setTelemetry] = useState<EngineTelemetry>({
    peakDb: -96,
    rmsDb: -96,
    clipping: false,
    sampleRate: 48000,
    baseLatencyMs: 0,
    gateOpen: false,
  });

  const [logs, setLogs] = useState<RoutingLogEntry[]>(() => [
    {
      id: 'init-1',
      timestamp: nowTime(),
      level: 'info',
      mode: detectInitialMode(),
      tag: 'Startup',
      message: 'Initialized SonicSync Pro web audio engine and loaded IMO Optimized defaults.',
    },
    {
      id: 'init-2',
      timestamp: nowTime(),
      level: 'warn',
      mode: detectInitialMode(),
      tag: 'Android',
      message:
        'Browser preview runs local Web Audio DSP. Download the Android source ZIP for Kotlin/Compose/Oboe + Root Mode tools.',
    },
  ]);

  const appendLog = useCallback(
    (level: LogLevel, tag: string, message: string) => {
      setLogs((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowTime(),
          level,
          mode,
          tag,
          message,
        },
        ...prev.slice(0, 149),
      ]);
    },
    [mode]
  );

  const handleUpdateEffects = useCallback((next: EffectsConfig) => {
    setEffects(next);
    sonicSyncEngine.applyEffects(next);
  }, []);

  const handlePatchEffects = useCallback((patch: Partial<EffectsConfig>) => {
    setEffects((prev) => {
      const next = { ...prev, ...patch };
      sonicSyncEngine.applyEffects(next);
      return next;
    });
  }, []);

  const handlePatchMixer = useCallback((patch: Partial<SourceMixerConfig>) => {
    setMixer((prev) => {
      const next = { ...prev, ...patch };
      sonicSyncEngine.applyMixer(next);
      return next;
    });
  }, []);

  const handleToggleEngine = useCallback(async () => {
    if (isRunning) {
      sonicSyncEngine.stopMicrophone();
      setIsMicActive(false);
      if (audioRef.current) {
        audioRef.current.pause();
        setIsMusicPlaying(false);
      }
      setIsRunning(false);
      appendLog('info', 'Engine', 'Stopped audio engine and released microphone capture.');
      return;
    }

    await sonicSyncEngine.ensureContext();
    sonicSyncEngine.applyEffects(effects);
    sonicSyncEngine.applyMixer(mixer);
    const micRes = await sonicSyncEngine.startMicrophone();
    setIsRunning(true);
    if (micRes.ok) {
      setIsMicActive(true);
      appendLog('info', 'Mic', 'Live microphone capture active at 48 kHz mono through voice DSP chain.');
    } else {
      setIsMicActive(false);
      appendLog('warn', 'Mic', `Engine active without mic (${micRes.error}). Music deck and soundboard remain usable.`);
    }
  }, [isRunning, effects, mixer, appendLog]);

  const handleToggleMic = useCallback(async () => {
    if (isMicActive) {
      sonicSyncEngine.stopMicrophone();
      setIsMicActive(false);
      appendLog('info', 'Mic', 'Microphone input muted and released.');
    } else {
      const res = await sonicSyncEngine.startMicrophone();
      if (res.ok) {
        setIsMicActive(true);
        setIsRunning(true);
        appendLog('info', 'Mic', 'Microphone input enabled.');
      } else {
        appendLog('error', 'Mic', res.error ?? 'Unable to open microphone.');
      }
    }
  }, [isMicActive, appendLog]);

  const handleApplyImoMode = useCallback(() => {
    const e = structuredClone(IMO_OPTIMIZED_PROFILE.effects);
    const m = structuredClone(IMO_OPTIMIZED_PROFILE.mixer);
    setEffects(e);
    setMixer(m);
    setActiveProfileId(IMO_OPTIMIZED_PROFILE.id);
    sonicSyncEngine.applyEffects(e);
    sonicSyncEngine.applyMixer(m);
    appendLog('info', 'Preset', 'Applied IMO Optimized Mode (speech EQ, noise gate, compressor, soft limiter).');
  }, [appendLog]);

  const handleTriggerPad = useCallback(
    async (pad: SoundPad) => {
      await sonicSyncEngine.playSoundPad(pad.id);
      if (!isRunning) setIsRunning(true);
      appendLog('info', 'Soundboard', `Triggered "${pad.name}" (${pad.category}).`);
    },
    [isRunning, appendLog]
  );

  const handleAddFiles = useCallback(
    (files: FileList) => {
      const added: TrackItem[] = Array.from(files).map((file) => ({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        url: URL.createObjectURL(file),
        sizeLabel: formatBytes(file.size),
        durationSec: 0,
      }));
      setTracks((prev) => [...prev, ...added]);
      if (!activeTrackId && added.length > 0) {
        setActiveTrackId(added[0].id);
      }
      appendLog('info', 'Deck', `Loaded ${added.length} local audio file(s).`);
    },
    [activeTrackId, appendLog]
  );

  const handleSelectTrack = useCallback(
    async (track: TrackItem) => {
      setActiveTrackId(track.id);
      const el = audioRef.current;
      if (!el) return;
      await sonicSyncEngine.attachMusicElement(el);
      el.src = track.url;
      el.loop = mixer.musicLoop;
      try {
        await el.play();
        setIsMusicPlaying(true);
        setIsRunning(true);
        appendLog('info', 'Deck', `Playing "${track.name}".`);
      } catch (err) {
        appendLog('error', 'Deck', err instanceof Error ? err.message : 'Playback failed.');
      }
    },
    [mixer.musicLoop, appendLog]
  );

  const handleToggleMusicPlay = useCallback(async () => {
    const el = audioRef.current;
    if (!el || tracks.length === 0) {
      setTab('sources');
      return;
    }
    if (!el.src) {
      await handleSelectTrack(tracks[0]);
      return;
    }
    await sonicSyncEngine.attachMusicElement(el);
    if (el.paused) {
      await el.play();
      setIsMusicPlaying(true);
      setIsRunning(true);
      appendLog('info', 'Deck', 'Resumed music playback.');
    } else {
      el.pause();
      setIsMusicPlaying(false);
      appendLog('info', 'Deck', 'Paused music playback.');
    }
  }, [tracks, handleSelectTrack, appendLog]);

  const handleRemoveTrack = useCallback(
    (id: string) => {
      setTracks((prev) => {
        const target = prev.find((t) => t.id === id);
        if (target) URL.revokeObjectURL(target.url);
        return prev.filter((t) => t.id !== id);
      });
      if (activeTrackId === id && audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = '';
        setIsMusicPlaying(false);
        setActiveTrackId(null);
      }
    },
    [activeTrackId]
  );

  const handleLoadProfile = useCallback(
    (profile: StudioProfile) => {
      const e = structuredClone(profile.effects);
      const m = structuredClone(profile.mixer);
      setEffects(e);
      setMixer(m);
      setActiveProfileId(profile.id);
      sonicSyncEngine.applyEffects(e);
      sonicSyncEngine.applyMixer(m);
      appendLog('info', 'Profile', `Loaded profile "${profile.name}".`);
    },
    [appendLog]
  );

  const handleSaveNewProfile = useCallback(
    (name: string, description: string) => {
      const created: StudioProfile = {
        id: `custom-${Date.now()}`,
        name,
        description,
        imoOptimized: false,
        updatedAt: 'Just now',
        effects: structuredClone(effects),
        mixer: structuredClone(mixer),
      };
      setProfiles((prev) => {
        const next = [...prev, created];
        try {
          localStorage.setItem(
            STORAGE_PROFILES_KEY,
            JSON.stringify(next.filter((p) => !p.builtIn))
          );
        } catch {
          // ignore quota error
        }
        return next;
      });
      setActiveProfileId(created.id);
      appendLog('info', 'Profile', `Saved custom profile "${name}".`);
    },
    [effects, mixer, appendLog]
  );

  const handleDeleteProfile = useCallback(
    (id: string) => {
      setProfiles((prev) => {
        const next = prev.filter((p) => p.id !== id);
        try {
          localStorage.setItem(
            STORAGE_PROFILES_KEY,
            JSON.stringify(next.filter((p) => !p.builtIn))
          );
        } catch {
          // ignore
        }
        return next;
      });
      if (activeProfileId === id) setActiveProfileId(IMO_OPTIMIZED_PROFILE.id);
    },
    [activeProfileId]
  );

  const handleModeChange = useCallback(
    (nextMode: OperatingMode) => {
      setMode(nextMode);
      const label =
        nextMode === 'root_mode'
          ? 'Root Mode (AudioFlinger / Policy Bridge)'
          : nextMode === 'non_root_15'
          ? 'Non-Root Mode (Android 15+ AAudio/Oboe)'
          : 'Android ≤14 (Root Required)';
      appendLog(nextMode === 'root_required_legacy' ? 'warn' : 'info', 'Mode', `Preview switched to ${label}.`);
    },
    [appendLog]
  );

  // Hotkeys for soundboard pads
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      const key = e.key.toUpperCase();
      const pad = SOUND_PADS.find((p) => p.hotkey === key);
      if (pad) {
        e.preventDefault();
        void handleTriggerPad(pad);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTriggerPad]);

  const modeLabel =
    mode === 'root_mode'
      ? 'Root Mode'
      : mode === 'non_root_15'
      ? 'Non-Root · Android 15+'
      : 'Root Required · Android ≤14';

  const modeShort = mode === 'root_mode' ? 'ROOT' : 'NON-ROOT';
  const peakPct = Math.max(0, Math.min(100, ((telemetry.peakDb + 60) / 60) * 100));

  return (
    <div className="min-h-screen bg-[#090A0D] text-[#F1F5F9] flex flex-col">
      <audio ref={audioRef} onEnded={() => { if (!mixer.musicLoop) setIsMusicPlaying(false); }} className="hidden" />

      {/* Top Bar Contract: Single row, 3 zones */}
      <header className="sticky top-0 z-40 h-16 border-b border-[#1E222B] bg-[#090A0D]/95 backdrop-blur-md">
        <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          <button
            onClick={() => setTab('studio')}
            className="text-base font-semibold tracking-tight text-[#F1F5F9] whitespace-nowrap shrink-0"
          >
            SonicSync Pro
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#94A3B8]">
            {(
              [
                { id: 'studio', label: 'Studio' },
                { id: 'sources', label: 'Sources' },
                { id: 'effects', label: 'Effects' },
                { id: 'profiles', label: 'Profiles' },
                { id: 'diagnostics', label: 'Diagnostics' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  tab === item.id
                    ? 'text-[#F1F5F9] border-[#3B82F6]'
                    : 'border-transparent hover:text-[#F1F5F9]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            onClick={handleToggleEngine}
            className={`px-4 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              isRunning
                ? 'bg-[#EF4444]/15 text-[#F87171] hover:bg-[#EF4444]/25'
                : 'bg-[#3B82F6] text-white hover:bg-[#2563EB]'
            }`}
          >
            {isRunning ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isRunning ? 'Stop Engine' : 'Start Engine'}</span>
          </button>
        </div>
      </header>

      {/* Mobile Navigation */}
      <nav className="md:hidden border-b border-[#1E222B] px-3 py-2 flex items-center gap-1 overflow-x-auto bg-[#0B0D12]">
        {(
          [
            { id: 'studio', label: 'Studio' },
            { id: 'sources', label: 'Sources' },
            { id: 'effects', label: 'Effects' },
            { id: 'profiles', label: 'Profiles' },
            { id: 'diagnostics', label: 'Diagnostics' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 ${
              tab === item.id ? 'bg-[#1D222D] text-[#F1F5F9]' : 'text-[#94A3B8]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* Main Content */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        {tab === 'studio' && (
          <>
            {/* Compact Hero & Primary Actions */}
            <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="text-xs text-[#94A3B8]">
                  IMO Ultimate Edition · {modeLabel} · {activeProfileId === 'imo-optimized' ? 'IMO Optimized active' : 'Custom profile'}
                </div>
                <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#F1F5F9] [text-wrap:balance]">
                  Low-latency virtual microphone and live audio mixer
                </h1>
                <p className="text-sm text-[#94A3B8] leading-relaxed">
                  Combine your microphone, local music tracks, and synthesized soundboard cues through a real-time DSP chain built for clear IMO voice and video calls.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  onClick={handleApplyImoMode}
                  className="px-4 py-2.5 rounded-lg text-xs font-medium bg-[#171A21] hover:bg-[#1F242E] text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />
                  <span>IMO Optimized Mode</span>
                </button>
                <button
                  onClick={() => setOverlayVisible((v) => !v)}
                  className="px-4 py-2.5 rounded-lg text-xs font-medium bg-[#171A21] hover:bg-[#1F242E] text-[#F1F5F9] flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Layers className="w-3.5 h-3.5 text-[#93C5FD]" />
                  <span>{overlayVisible ? 'Hide Floating Panel' : 'Floating Panel'}</span>
                </button>
                <a
                  href="/downloads/SonicSync-Pro-IMO-Ultimate-Android-Source.zip"
                  download="SonicSync-Pro-IMO-Ultimate-Android-Source.zip"
                  className="px-4 py-2.5 rounded-lg text-xs font-medium bg-[#171A21] hover:bg-[#1F242E] text-[#CBD5E1] flex items-center gap-1.5 whitespace-nowrap transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Android Source ZIP</span>
                </a>
              </div>
            </section>

            {/* Root Required Warning when Android <= 14 selected */}
            {mode === 'root_required_legacy' && (
              <div className="rounded-xl bg-[#F59E0B]/10 border border-[#F59E0B]/30 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium text-[#FDE68A]">Root Required on Android 14 and Below</p>
                  <p className="text-[#CBD5E1] text-xs mt-0.5 leading-relaxed">
                    System-level microphone injection into IMO on Android 14 or older requires verified root access (Magisk / KernelSU). Local DSP processing, music mixing, and soundboard playback remain available.
                  </p>
                </div>
              </div>
            )}

            {/* Primary Studio Split: Live Monitor + Master Channel Rack */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <section className="lg:col-span-8 rounded-xl bg-[#111318] border border-[#232732] p-5 flex flex-col justify-between gap-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-sm font-medium text-[#F1F5F9]">Master Output Monitor</h2>
                    <p className="text-xs text-[#64748B] font-mono mt-0.5">
                      {(telemetry.sampleRate / 1000).toFixed(1)} kHz · {isRunning ? `${telemetry.baseLatencyMs.toFixed(1)} ms latency` : 'Idle'} · Gate {telemetry.gateOpen ? 'Open' : 'Closed'}
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <div className={`text-sm font-medium ${telemetry.clipping ? 'text-[#EF4444]' : 'text-[#E2E8F0]'}`}>
                      {telemetry.peakDb <= -90 ? '-∞' : `${telemetry.peakDb.toFixed(1)}`} dBFS
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      {telemetry.clipping ? 'Peak limiting' : 'Peak level'}
                    </div>
                  </div>
                </div>

                <LiveWaveformCanvas active={isRunning} onTelemetry={setTelemetry} />

                {/* Peak bar */}
                <div className="space-y-2">
                  <div className="h-2 w-full rounded-full bg-[#0B0D12] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-75 ${
                        telemetry.clipping ? 'bg-[#EF4444]' : peakPct > 78 ? 'bg-[#F59E0B]' : 'bg-[#10B981]'
                      }`}
                      style={{ width: `${isRunning ? peakPct : 0}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-mono text-[#64748B]">
                    <span>-60</span>
                    <span>-36</span>
                    <span>-18</span>
                    <span>-6</span>
                    <span>0 dBFS</span>
                  </div>
                </div>
              </section>

              {/* Quick Multi-Source Mixer */}
              <section className="lg:col-span-4 rounded-xl bg-[#111318] border border-[#232732] p-5 flex flex-col justify-between gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-medium text-[#F1F5F9]">Channel Mixer</h2>
                  <button
                    onClick={() => handlePatchMixer({ monitorEnabled: !mixer.monitorEnabled })}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                      mixer.monitorEnabled ? 'bg-[#10B981]/20 text-[#34D399]' : 'bg-[#171A21] text-[#94A3B8]'
                    }`}
                  >
                    <Headphones className="w-3.5 h-3.5" />
                    <span>Monitor {mixer.monitorEnabled ? 'On' : 'Off'}</span>
                  </button>
                </div>

                <div className="space-y-4">
                  {[
                    { label: 'Microphone', val: mixer.micVolume, muted: mixer.micMuted, max: 2, onVal: (v: number) => handlePatchMixer({ micVolume: v }), onMute: () => handlePatchMixer({ micMuted: !mixer.micMuted }) },
                    { label: 'Local Music', val: mixer.musicVolume, muted: mixer.musicMuted, max: 1.5, onVal: (v: number) => handlePatchMixer({ musicVolume: v }), onMute: () => handlePatchMixer({ musicMuted: !mixer.musicMuted }) },
                    { label: 'Soundboard', val: mixer.soundboardVolume, muted: mixer.soundboardMuted, max: 1.5, onVal: (v: number) => handlePatchMixer({ soundboardVolume: v }), onMute: () => handlePatchMixer({ soundboardMuted: !mixer.soundboardMuted }) },
                    { label: 'Master Out', val: mixer.masterVolume, muted: false, max: 1.5, onVal: (v: number) => handlePatchMixer({ masterVolume: v }) },
                  ].map((ch) => (
                    <div key={ch.label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#CBD5E1]">{ch.label}</span>
                        <div className="flex items-center gap-2">
                          {ch.onMute && (
                            <button
                              onClick={ch.onMute}
                              className={`text-[11px] font-medium ${ch.muted ? 'text-[#EF4444]' : 'text-[#64748B] hover:text-[#CBD5E1]'}`}
                            >
                              {ch.muted ? 'Muted' : 'Mute'}
                            </button>
                          )}
                          <span className="font-mono text-[#E2E8F0] w-10 text-right">
                            {Math.round(ch.val * 100)}%
                          </span>
                        </div>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={ch.max}
                        step={0.01}
                        value={ch.val}
                        onChange={(e) => ch.onVal(parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-[#1F242E] rounded-lg cursor-pointer"
                      />
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[#232732]">
                  <button
                    onClick={handleToggleMic}
                    className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                      isMicActive ? 'bg-[#10B981]/20 text-[#34D399]' : 'bg-[#171A21] text-[#E2E8F0] hover:bg-[#1F242E]'
                    }`}
                  >
                    {isMicActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                    <span>{isMicActive ? 'Mic Live' : 'Mic Off'}</span>
                  </button>
                  <button
                    onClick={handleToggleMusicPlay}
                    className="py-2 rounded-lg text-xs font-medium bg-[#171A21] hover:bg-[#1F242E] text-[#E2E8F0] transition-colors"
                  >
                    {isMusicPlaying ? 'Pause Music' : tracks.length > 0 ? 'Play Music' : 'Load Music'}
                  </button>
                </div>
              </section>
            </div>

            {/* 4-Column Quick Soundboard Strip */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium text-[#CBD5E1]">Quick Soundboard Cues</h2>
                <button
                  onClick={() => setTab('sources')}
                  className="text-xs text-[#93C5FD] hover:text-white transition-colors"
                >
                  View all 12 pads
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {SOUND_PADS.slice(0, 4).map((pad) => (
                  <button
                    key={pad.id}
                    onClick={() => void handleTriggerPad(pad)}
                    className="rounded-xl bg-[#111318] border border-[#232732] hover:border-[#3B82F6]/60 p-4 text-left transition-colors"
                  >
                    <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                      <span>{pad.category}</span>
                      <span className="font-mono">Key {pad.hotkey}</span>
                    </div>
                    <div className="text-sm font-medium text-[#F1F5F9] mt-1">{pad.name}</div>
                  </button>
                ))}
              </div>
            </section>
          </>
        )}

        {tab === 'sources' && (
          <SourcesPanel
            isMicActive={isMicActive}
            mixer={mixer}
            tracks={tracks}
            activeTrackId={activeTrackId}
            isMusicPlaying={isMusicPlaying}
            pads={SOUND_PADS}
            onToggleMic={handleToggleMic}
            onUpdateMixer={handlePatchMixer}
            onAddFiles={handleAddFiles}
            onSelectTrack={handleSelectTrack}
            onToggleMusicPlay={handleToggleMusicPlay}
            onRemoveTrack={handleRemoveTrack}
            onTriggerPad={handleTriggerPad}
          />
        )}

        {tab === 'effects' && (
          <EffectsRack
            effects={effects}
            onChange={handleUpdateEffects}
            onResetEffects={handleApplyImoMode}
          />
        )}

        {tab === 'profiles' && (
          <ProfilesView
            profiles={profiles}
            activeProfileId={activeProfileId}
            onLoadProfile={handleLoadProfile}
            onSaveNewProfile={handleSaveNewProfile}
            onDeleteProfile={handleDeleteProfile}
          />
        )}

        {tab === 'diagnostics' && (
          <DiagnosticsView
            mode={mode}
            onSelectMode={handleModeChange}
            logs={logs}
            onClearLogs={() => setLogs([])}
          />
        )}
      </main>

      {/* Draggable Floating Control Overlay */}
      <FloatingOverlayPanel
        visible={overlayVisible}
        isRunning={isRunning}
        modeShort={modeShort}
        mixer={mixer}
        effects={effects}
        quickPads={SOUND_PADS}
        onClose={() => setOverlayVisible(false)}
        onToggleRun={handleToggleEngine}
        onToggleMusicPlay={handleToggleMusicPlay}
        isMusicPlaying={isMusicPlaying}
        onUpdateMixer={handlePatchMixer}
        onUpdateEffects={handlePatchEffects}
        onTriggerPad={handleTriggerPad}
        onApplyImoMode={handleApplyImoMode}
      />

      <footer className="border-t border-[#1E222B] py-5 px-4 sm:px-6">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>SonicSync Pro – IMO Ultimate Edition</span>
          <span>Dual-Mode Android Source · Real-Time Web Audio Studio</span>
        </div>
      </footer>
    </div>
  );
}
