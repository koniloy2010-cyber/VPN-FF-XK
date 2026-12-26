export type OperatingMode = 'non_root_15' | 'root_mode' | 'root_required_legacy';

export type LogLevel = 'info' | 'warn' | 'error';

export interface RoutingLogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  mode: OperatingMode;
  tag: string;
  message: string;
}

export interface EqSettings {
  hz60: number;
  hz230: number;
  hz910: number;
  hz3600: number;
  hz12000: number;
}

export interface EffectsConfig {
  gateEnabled: boolean;
  gateThresholdDb: number;
  eqEnabled: boolean;
  eq: EqSettings;
  compressorEnabled: boolean;
  compressorThresholdDb: number;
  compressorRatio: number;
  pitchEnabled: boolean;
  pitchSemitones: number;
  reverbEnabled: boolean;
  reverbMix: number;
  echoEnabled: boolean;
  echoDelayMs: number;
  echoFeedback: number;
  echoMix: number;
  robotEnabled: boolean;
  robotFreqHz: number;
  limiterEnabled: boolean;
}

export interface SourceMixerConfig {
  micVolume: number;
  micMuted: boolean;
  echoCancellation: boolean;
  noiseSuppression: boolean;
  autoGainControl: boolean;
  musicVolume: number;
  musicMuted: boolean;
  musicLoop: boolean;
  soundboardVolume: number;
  soundboardMuted: boolean;
  masterVolume: number;
  monitorEnabled: boolean;
}

export interface StudioProfile {
  id: string;
  name: string;
  description: string;
  imoOptimized: boolean;
  updatedAt: string;
  effects: EffectsConfig;
  mixer: SourceMixerConfig;
  builtIn?: boolean;
}

export type SoundCategory = 'Reactions' | 'Transitions' | 'Alerts';

export interface SoundPad {
  id: string;
  name: string;
  category: SoundCategory;
  durationLabel: string;
  hotkey: string;
}

export interface TrackItem {
  id: string;
  name: string;
  url: string;
  sizeLabel: string;
  durationSec: number;
}

export interface EngineTelemetry {
  peakDb: number;
  rmsDb: number;
  clipping: boolean;
  sampleRate: number;
  baseLatencyMs: number;
  gateOpen: boolean;
}
