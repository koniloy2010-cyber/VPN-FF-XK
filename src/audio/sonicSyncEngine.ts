import { IMO_OPTIMIZED_PROFILE } from './sonicSyncPresets.ts';
import {
  EffectsConfig,
  EngineTelemetry,
  SourceMixerConfig,
} from './sonicSyncTypes.ts';

function createRoomImpulse(ctx: AudioContext, durationSec = 1.6, decay = 2.6): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const channelData = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      channelData[i] = (Math.random() * 2 - 1) * env;
    }
  }
  return impulse;
}

class SonicSyncWebEngine {
  private ctx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private micSource: MediaStreamAudioSourceNode | null = null;
  private micGain: GainNode | null = null;

  private musicEl: HTMLAudioElement | null = null;
  private musicSource: MediaElementAudioSourceNode | null = null;
  private musicGain: GainNode | null = null;

  private soundboardGain: GainNode | null = null;

  // DSP nodes (voice bus)
  private gateGain: GainNode | null = null;
  private eqNodes: BiquadFilterNode[] = [];
  private compressor: DynamicsCompressorNode | null = null;
  private robotCarrier: OscillatorNode | null = null;
  private robotModGain: GainNode | null = null;
  private robotWetGain: GainNode | null = null;
  private robotDryGain: GainNode | null = null;

  // Pitch shift approximation via dual modulated delay
  private pitchDelay: DelayNode | null = null;
  private pitchLfo: OscillatorNode | null = null;
  private pitchDepth: GainNode | null = null;

  // Echo & Reverb sends
  private echoDelay: DelayNode | null = null;
  private echoFeedback: GainNode | null = null;
  private echoDamp: BiquadFilterNode | null = null;
  private echoWet: GainNode | null = null;

  private reverbNode: ConvolverNode | null = null;
  private reverbWet: GainNode | null = null;

  // Master bus
  private mixBus: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private monitorGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private micAnalyser: AnalyserNode | null = null;

  private effects: EffectsConfig = structuredClone(IMO_OPTIMIZED_PROFILE.effects);
  private mixer: SourceMixerConfig = structuredClone(IMO_OPTIMIZED_PROFILE.mixer);

  private timeDomainData = new Float32Array(1024);
  private micTimeData = new Float32Array(512);
  private isMicOpen = false;
  private gateOpen = true;

  public async ensureContext(): Promise<AudioContext> {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      this.buildGraph(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }
    return this.ctx;
  }

  private buildGraph(ctx: AudioContext) {
    this.mixBus = ctx.createGain();
    this.mixBus.gain.value = 1;

    // Mic voice bus -> gate -> eq -> pitch -> robot -> compressor -> mixBus
    this.micGain = ctx.createGain();
    this.gateGain = ctx.createGain();
    this.micAnalyser = ctx.createAnalyser();
    this.micAnalyser.fftSize = 512;

    const freqs = [60, 230, 910, 3600, 12000];
    const types: BiquadFilterType[] = ['lowshelf', 'peaking', 'peaking', 'peaking', 'highshelf'];
    this.eqNodes = freqs.map((f, idx) => {
      const filter = ctx.createBiquadFilter();
      filter.type = types[idx];
      filter.frequency.value = f;
      filter.Q.value = 1.1;
      return filter;
    });

    this.pitchDelay = ctx.createDelay(0.12);
    this.pitchDelay.delayTime.value = 0.02;
    this.pitchLfo = ctx.createOscillator();
    this.pitchLfo.type = 'triangle';
    this.pitchLfo.frequency.value = 4.5;
    this.pitchDepth = ctx.createGain();
    this.pitchDepth.gain.value = 0;
    this.pitchLfo.connect(this.pitchDepth);
    this.pitchDepth.connect(this.pitchDelay.delayTime);
    this.pitchLfo.start();

    this.robotDryGain = ctx.createGain();
    this.robotWetGain = ctx.createGain();
    this.robotModGain = ctx.createGain();
    this.robotModGain.gain.value = 0;
    this.robotCarrier = ctx.createOscillator();
    this.robotCarrier.type = 'sine';
    this.robotCarrier.frequency.value = this.effects.robotFreqHz;
    this.robotCarrier.connect(this.robotModGain.gain);
    this.robotCarrier.start();

    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.attack.value = 0.008;
    this.compressor.release.value = 0.16;

    // Chain voice bus
    this.micGain.connect(this.micAnalyser);
    this.micGain.connect(this.gateGain);
    let node: AudioNode = this.gateGain;
    for (const eq of this.eqNodes) {
      node.connect(eq);
      node = eq;
    }
    node.connect(this.pitchDelay);
    this.pitchDelay.connect(this.robotDryGain);
    this.pitchDelay.connect(this.robotModGain);
    this.robotModGain.connect(this.robotWetGain);
    this.robotDryGain.connect(this.compressor);
    this.robotWetGain.connect(this.compressor);
    this.compressor.connect(this.mixBus);

    // Echo send
    this.echoDelay = ctx.createDelay(1.0);
    this.echoFeedback = ctx.createGain();
    this.echoDamp = ctx.createBiquadFilter();
    this.echoDamp.type = 'lowpass';
    this.echoDamp.frequency.value = 3200;
    this.echoWet = ctx.createGain();
    this.compressor.connect(this.echoDelay);
    this.echoDelay.connect(this.echoDamp);
    this.echoDamp.connect(this.echoFeedback);
    this.echoFeedback.connect(this.echoDelay);
    this.echoDamp.connect(this.echoWet);
    this.echoWet.connect(this.mixBus);

    // Reverb send
    this.reverbNode = ctx.createConvolver();
    this.reverbNode.buffer = createRoomImpulse(ctx);
    this.reverbWet = ctx.createGain();
    this.compressor.connect(this.reverbNode);
    this.reverbNode.connect(this.reverbWet);
    this.reverbWet.connect(this.mixBus);

    // Music & Soundboard buses
    this.musicGain = ctx.createGain();
    this.musicGain.connect(this.mixBus);

    this.soundboardGain = ctx.createGain();
    this.soundboardGain.connect(this.mixBus);

    // Master stage -> limiter -> analyser -> optional speaker monitor
    this.masterGain = ctx.createGain();
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -1.5;
    this.limiter.knee.value = 2;
    this.limiter.ratio.value = 20;
    this.limiter.attack.value = 0.002;
    this.limiter.release.value = 0.06;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.72;

    this.monitorGain = ctx.createGain();

    this.mixBus.connect(this.masterGain);
    this.masterGain.connect(this.limiter);
    this.limiter.connect(this.analyser);
    this.analyser.connect(this.monitorGain);
    this.monitorGain.connect(ctx.destination);

    this.applyEffects(this.effects);
    this.applyMixer(this.mixer);
  }

  public async startMicrophone(): Promise<{ ok: boolean; error?: string }> {
    try {
      const ctx = await this.ensureContext();
      this.stopMicrophone();
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: this.mixer.echoCancellation,
          noiseSuppression: this.mixer.noiseSuppression,
          autoGainControl: this.mixer.autoGainControl,
          channelCount: 1,
        },
        video: false,
      });
      this.micStream = stream;
      this.micSource = ctx.createMediaStreamSource(stream);
      if (this.micGain) {
        this.micSource.connect(this.micGain);
      }
      this.isMicOpen = true;
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Microphone permission denied or unavailable.';
      return { ok: false, error: msg };
    }
  }

  public stopMicrophone() {
    if (this.micSource) {
      try {
        this.micSource.disconnect();
      } catch {
        // ignore
      }
      this.micSource = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((t) => t.stop());
      this.micStream = null;
    }
    this.isMicOpen = false;
  }

  public getMicActive(): boolean {
    return this.isMicOpen;
  }

  public async attachMusicElement(el: HTMLAudioElement) {
    const ctx = await this.ensureContext();
    if (this.musicEl === el && this.musicSource) return;
    if (this.musicSource) {
      try {
        this.musicSource.disconnect();
      } catch {
        // ignore
      }
    }
    this.musicEl = el;
    el.loop = this.mixer.musicLoop;
    this.musicSource = ctx.createMediaElementSource(el);
    if (this.musicGain) {
      this.musicSource.connect(this.musicGain);
    }
  }

  public applyEffects(cfg: EffectsConfig) {
    this.effects = structuredClone(cfg);
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const eqValues = [cfg.eq.hz60, cfg.eq.hz230, cfg.eq.hz910, cfg.eq.hz3600, cfg.eq.hz12000];
    this.eqNodes.forEach((node, idx) => {
      node.gain.setTargetAtTime(cfg.eqEnabled ? eqValues[idx] : 0, now, 0.02);
    });

    if (this.compressor) {
      this.compressor.threshold.setTargetAtTime(cfg.compressorEnabled ? cfg.compressorThresholdDb : 0, now, 0.02);
      this.compressor.ratio.setTargetAtTime(cfg.compressorEnabled ? cfg.compressorRatio : 1, now, 0.02);
    }

    if (this.pitchDepth && this.pitchLfo) {
      const semi = cfg.pitchEnabled ? Math.abs(cfg.pitchSemitones) : 0;
      const depth = semi === 0 ? 0 : Math.min(0.014, semi * 0.0014);
      this.pitchDepth.gain.setTargetAtTime(depth, now, 0.02);
      this.pitchLfo.frequency.setTargetAtTime(cfg.pitchSemitones >= 0 ? 6.5 : 3.2, now, 0.03);
    }

    if (this.robotCarrier && this.robotDryGain && this.robotWetGain) {
      this.robotCarrier.frequency.setTargetAtTime(cfg.robotFreqHz, now, 0.02);
      this.robotDryGain.gain.setTargetAtTime(cfg.robotEnabled ? 0.25 : 1, now, 0.02);
      this.robotWetGain.gain.setTargetAtTime(cfg.robotEnabled ? 0.85 : 0, now, 0.02);
    }

    if (this.echoDelay && this.echoFeedback && this.echoWet) {
      this.echoDelay.delayTime.setTargetAtTime(Math.max(0.04, Math.min(0.95, cfg.echoDelayMs / 1000)), now, 0.03);
      this.echoFeedback.gain.setTargetAtTime(cfg.echoEnabled ? Math.min(0.75, cfg.echoFeedback) : 0, now, 0.02);
      this.echoWet.gain.setTargetAtTime(cfg.echoEnabled ? cfg.echoMix : 0, now, 0.02);
    }

    if (this.reverbWet) {
      this.reverbWet.gain.setTargetAtTime(cfg.reverbEnabled ? cfg.reverbMix : 0, now, 0.02);
    }

    if (this.limiter) {
      this.limiter.ratio.setTargetAtTime(cfg.limiterEnabled ? 20 : 1, now, 0.02);
      this.limiter.threshold.setTargetAtTime(cfg.limiterEnabled ? -1.5 : 0, now, 0.02);
    }
  }

  public applyMixer(cfg: SourceMixerConfig) {
    this.mixer = structuredClone(cfg);
    if (this.musicEl) {
      this.musicEl.loop = cfg.musicLoop;
    }
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    this.micGain?.gain.setTargetAtTime(cfg.micMuted ? 0 : cfg.micVolume, now, 0.015);
    this.musicGain?.gain.setTargetAtTime(cfg.musicMuted ? 0 : cfg.musicVolume, now, 0.015);
    this.soundboardGain?.gain.setTargetAtTime(cfg.soundboardMuted ? 0 : cfg.soundboardVolume, now, 0.015);
    this.masterGain?.gain.setTargetAtTime(cfg.masterVolume, now, 0.015);
    this.monitorGain?.gain.setTargetAtTime(cfg.monitorEnabled ? 1 : 0, now, 0.02);
  }

  public async playSoundPad(padId: string) {
    const ctx = await this.ensureContext();
    const target = this.soundboardGain ?? ctx.destination;
    const now = ctx.currentTime;

    const makeOsc = (type: OscillatorType, startF: number, endF: number, dur: number, vol: number, startOffset = 0) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startF, now + startOffset);
      if (endF !== startF) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, endF), now + startOffset + dur);
      }
      g.gain.setValueAtTime(0.0001, now + startOffset);
      g.gain.linearRampToValueAtTime(vol, now + startOffset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + dur);
      osc.connect(g);
      g.connect(target);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.02);
    };

    const makeNoise = (dur: number, filterFreq: number, type: BiquadFilterType, vol: number, endFreq?: number) => {
      const bufferSize = Math.floor(ctx.sampleRate * dur);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const f = ctx.createBiquadFilter();
      f.type = type;
      f.frequency.setValueAtTime(filterFreq, now);
      if (endFreq) f.frequency.exponentialRampToValueAtTime(endFreq, now + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(f);
      f.connect(g);
      g.connect(target);
      src.start(now);
    };

    switch (padId) {
      case 'airhorn':
        [0, 0.22, 0.44].forEach((offset, i) => {
          const dur = i === 2 ? 0.6 : 0.16;
          makeOsc('sawtooth', 480, 465, dur, 0.18, offset);
          makeOsc('square', 720, 700, dur, 0.1, offset);
        });
        break;
      case 'boom':
        makeOsc('sine', 120, 34, 0.85, 0.55);
        makeOsc('triangle', 90, 42, 0.45, 0.2);
        break;
      case 'applause':
        makeNoise(1.5, 1600, 'bandpass', 0.26, 2200);
        break;
      case 'crowd_cheer':
        makeNoise(1.3, 950, 'bandpass', 0.22, 1800);
        makeOsc('triangle', 320, 520, 1.0, 0.06);
        break;
      case 'whoosh':
        makeNoise(0.75, 220, 'bandpass', 0.28, 2800);
        break;
      case 'riser':
        makeOsc('sawtooth', 140, 880, 1.4, 0.12);
        makeNoise(1.4, 300, 'highpass', 0.12, 4200);
        break;
      case 'drum_hit':
        makeOsc('sine', 180, 46, 0.42, 0.6);
        makeNoise(0.12, 3200, 'highpass', 0.12);
        break;
      case 'scratch':
        makeOsc('sawtooth', 620, 95, 0.45, 0.2);
        makeOsc('triangle', 220, 720, 0.22, 0.12, 0.24);
        break;
      case 'chime':
        makeOsc('sine', 523.25, 523.25, 0.45, 0.2, 0);
        makeOsc('sine', 659.25, 659.25, 0.45, 0.2, 0.12);
        makeOsc('sine', 783.99, 783.99, 0.6, 0.22, 0.24);
        break;
      case 'bell':
        makeOsc('sine', 880, 880, 0.95, 0.22);
        makeOsc('sine', 1760, 1760, 0.65, 0.1);
        break;
      case 'siren':
        makeOsc('sawtooth', 640, 1280, 0.5, 0.14, 0);
        makeOsc('sawtooth', 1280, 640, 0.5, 0.14, 0.5);
        break;
      case 'ping':
      default:
        makeOsc('sine', 1046.5, 1046.5, 0.32, 0.22);
        break;
    }

    // Play soundboard pads briefly through speakers so users always hear previews even with monitor off
    if (this.monitorGain && !this.mixer.monitorEnabled) {
      this.monitorGain.gain.setTargetAtTime(0.85, now, 0.01);
      window.setTimeout(() => {
        if (this.ctx && this.monitorGain && !this.mixer.monitorEnabled) {
          this.monitorGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
        }
      }, 1700);
    }
  }

  public sampleTelemetry(): { telemetry: EngineTelemetry; waveform: Float32Array } {
    if (!this.analyser || !this.ctx) {
      return {
        telemetry: {
          peakDb: -96,
          rmsDb: -96,
          clipping: false,
          sampleRate: 48000,
          baseLatencyMs: 0,
          gateOpen: false,
        },
        waveform: this.timeDomainData,
      };
    }

    this.analyser.getFloatTimeDomainData(this.timeDomainData);

    // Update live voice noise gate on microphone input envelope
    if (this.micAnalyser && this.gateGain && this.isMicOpen) {
      this.micAnalyser.getFloatTimeDomainData(this.micTimeData);
      let mSum = 0;
      for (let i = 0; i < this.micTimeData.length; i++) {
        mSum += this.micTimeData[i] * this.micTimeData[i];
      }
      const mRms = Math.sqrt(mSum / this.micTimeData.length);
      const mDb = mRms > 1e-5 ? 20 * Math.log10(mRms) : -96;
      const open = !this.effects.gateEnabled || mDb >= this.effects.gateThresholdDb;
      this.gateOpen = open;
      this.gateGain.gain.setTargetAtTime(open ? 1 : 0.02, this.ctx.currentTime, open ? 0.008 : 0.05);
    }

    let peak = 0;
    let sumSq = 0;
    for (let i = 0; i < this.timeDomainData.length; i++) {
      const s = this.timeDomainData[i];
      const a = Math.abs(s);
      if (a > peak) peak = a;
      sumSq += s * s;
    }
    const rms = Math.sqrt(sumSq / this.timeDomainData.length);
    const peakDb = peak > 1e-5 ? 20 * Math.log10(peak) : -96;
    const rmsDb = rms > 1e-5 ? 20 * Math.log10(rms) : -96;

    return {
      telemetry: {
        peakDb,
        rmsDb,
        clipping: peak >= 0.96,
        sampleRate: this.ctx.sampleRate,
        baseLatencyMs: Math.round(((this.ctx.baseLatency ?? 0) + (this.ctx.outputLatency ?? 0)) * 10000) / 10,
        gateOpen: this.gateOpen,
      },
      waveform: this.timeDomainData,
    };
  }
}

export const sonicSyncEngine = new SonicSyncWebEngine();
