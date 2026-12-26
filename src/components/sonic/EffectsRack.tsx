import React from 'react';
import { EffectsConfig, EqSettings } from '../../audio/sonicSyncTypes.ts';

interface EffectsRackProps {
  effects: EffectsConfig;
  onChange: (next: EffectsConfig) => void;
  onResetEffects: () => void;
}

const EQ_BANDS: { key: keyof EqSettings; label: string }[] = [
  { key: 'hz60', label: '60 Hz' },
  { key: 'hz230', label: '230 Hz' },
  { key: 'hz910', label: '910 Hz' },
  { key: 'hz3600', label: '3.6 kHz' },
  { key: 'hz12000', label: '12 kHz' },
];

export const EffectsRack: React.FC<EffectsRackProps> = ({ effects, onChange, onResetEffects }) => {
  const patch = (partial: Partial<EffectsConfig>) => onChange({ ...effects, ...partial });
  const patchEq = (key: keyof EqSettings, val: number) =>
    onChange({ ...effects, eq: { ...effects.eq, [key]: val } });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight text-[#F1F5F9]">Real-Time Effects Chain</h2>
          <p className="text-sm text-[#94A3B8] mt-1">
            Voice bus order: Noise Gate, 5-Band EQ, Pitch Shift, Robot Ring Mod, Compressor, Echo, Reverb, and Peak Limiter.
          </p>
        </div>
        <button
          onClick={onResetEffects}
          className="self-start sm:self-auto px-4 py-2 rounded-lg text-xs font-medium bg-[#171A21] hover:bg-[#1F242E] text-[#E2E8F0] transition-colors whitespace-nowrap"
        >
          Reset to IMO Defaults
        </button>
      </div>

      {/* 5-Band EQ */}
      <section className="rounded-xl bg-[#111318] border border-[#232732] p-5 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-medium text-[#F1F5F9]">5-Band Vocal Equalizer</h3>
            <p className="text-xs text-[#94A3B8]">Low-shelf, peaking mid clarity, and high-shelf air control.</p>
          </div>
          <button
            onClick={() => patch({ eqEnabled: !effects.eqEnabled })}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              effects.eqEnabled ? 'bg-[#3B82F6] text-white' : 'bg-[#171A21] text-[#94A3B8]'
            }`}
          >
            {effects.eqEnabled ? 'Enabled' : 'Bypassed'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {EQ_BANDS.map((band) => {
            const val = effects.eq[band.key];
            return (
              <div key={band.key} className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#94A3B8]">{band.label}</span>
                  <span className="font-mono text-[#E2E8F0]">
                    {val > 0 ? `+${val.toFixed(1)}` : val.toFixed(1)} dB
                  </span>
                </div>
                <input
                  type="range"
                  min={-12}
                  max={12}
                  step={0.5}
                  value={val}
                  onChange={(e) => patchEq(band.key, parseFloat(e.target.value))}
                  className="w-full h-1.5 bg-[#1F242E] rounded-lg cursor-pointer"
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Dynamics & Character Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Noise Gate */}
        <section className="rounded-xl bg-[#111318] border border-[#232732] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-[#F1F5F9]">Noise Gate</h3>
              <p className="text-xs text-[#94A3B8]">Attenuates background hum between phrases.</p>
            </div>
            <button
              onClick={() => patch({ gateEnabled: !effects.gateEnabled })}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                effects.gateEnabled ? 'bg-[#3B82F6] text-white' : 'bg-[#171A21] text-[#94A3B8]'
              }`}
            >
              {effects.gateEnabled ? 'On' : 'Off'}
            </button>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#94A3B8]">Threshold</span>
              <span className="font-mono text-[#E2E8F0]">{effects.gateThresholdDb.toFixed(0)} dBFS</span>
            </div>
            <input
              type="range"
              min={-70}
              max={-18}
              step={1}
              value={effects.gateThresholdDb}
              onChange={(e) => patch({ gateThresholdDb: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-[#1F242E] rounded-lg cursor-pointer"
            />
          </div>
        </section>

        {/* Compressor & Limiter */}
        <section className="rounded-xl bg-[#111318] border border-[#232732] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-[#F1F5F9]">Compressor &amp; Limiter</h3>
              <p className="text-xs text-[#94A3B8]">Keeps voice loudness consistent without clipping.</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => patch({ limiterEnabled: !effects.limiterEnabled })}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-medium ${
                  effects.limiterEnabled ? 'bg-[#10B981]/20 text-[#34D399]' : 'bg-[#171A21] text-[#94A3B8]'
                }`}
              >
                Limiter {effects.limiterEnabled ? 'On' : 'Off'}
              </button>
              <button
                onClick={() => patch({ compressorEnabled: !effects.compressorEnabled })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                  effects.compressorEnabled ? 'bg-[#3B82F6] text-white' : 'bg-[#171A21] text-[#94A3B8]'
                }`}
              >
                {effects.compressorEnabled ? 'On' : 'Off'}
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#94A3B8]">Threshold</span>
                <span className="font-mono text-[#E2E8F0]">{effects.compressorThresholdDb} dB</span>
              </div>
              <input
                type="range"
                min={-40}
                max={-4}
                step={1}
                value={effects.compressorThresholdDb}
                onChange={(e) => patch({ compressorThresholdDb: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-[#1F242E] rounded-lg cursor-pointer"
              />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#94A3B8]">Ratio</span>
                <span className="font-mono text-[#E2E8F0]">{effects.compressorRatio.toFixed(1)}:1</span>
              </div>
              <input
                type="range"
                min={1}
                max={12}
                step={0.5}
                value={effects.compressorRatio}
                onChange={(e) => patch({ compressorRatio: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-[#1F242E] rounded-lg cursor-pointer"
              />
            </div>
          </div>
        </section>

        {/* Pitch Shift */}
        <section className="rounded-xl bg-[#111318] border border-[#232732] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-[#F1F5F9]">Pitch Modulation</h3>
              <p className="text-xs text-[#94A3B8]">Subtle formant shift depth in semitones.</p>
            </div>
            <button
              onClick={() => patch({ pitchEnabled: !effects.pitchEnabled })}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                effects.pitchEnabled ? 'bg-[#3B82F6] text-white' : 'bg-[#171A21] text-[#94A3B8]'
              }`}
            >
              {effects.pitchEnabled ? 'On' : 'Off'}
            </button>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#94A3B8]">Shift</span>
              <span className="font-mono text-[#E2E8F0]">
                {effects.pitchSemitones > 0 ? `+${effects.pitchSemitones}` : effects.pitchSemitones} st
              </span>
            </div>
            <input
              type="range"
              min={-12}
              max={12}
              step={1}
              value={effects.pitchSemitones}
              onChange={(e) => patch({ pitchSemitones: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-[#1F242E] rounded-lg cursor-pointer"
            />
          </div>
        </section>

        {/* Robot Voice */}
        <section className="rounded-xl bg-[#111318] border border-[#232732] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-[#F1F5F9]">Robot Ring Modulator</h3>
              <p className="text-xs text-[#94A3B8]">Metallic vocal carrier modulation.</p>
            </div>
            <button
              onClick={() => patch({ robotEnabled: !effects.robotEnabled })}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                effects.robotEnabled ? 'bg-[#3B82F6] text-white' : 'bg-[#171A21] text-[#94A3B8]'
              }`}
            >
              {effects.robotEnabled ? 'On' : 'Off'}
            </button>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#94A3B8]">Carrier frequency</span>
              <span className="font-mono text-[#E2E8F0]">{effects.robotFreqHz} Hz</span>
            </div>
            <input
              type="range"
              min={35}
              max={280}
              step={5}
              value={effects.robotFreqHz}
              onChange={(e) => patch({ robotFreqHz: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-[#1F242E] rounded-lg cursor-pointer"
            />
          </div>
        </section>

        {/* Echo */}
        <section className="rounded-xl bg-[#111318] border border-[#232732] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-[#F1F5F9]">Echo Delay</h3>
              <p className="text-xs text-[#94A3B8]">High-frequency damped feedback delay line.</p>
            </div>
            <button
              onClick={() => patch({ echoEnabled: !effects.echoEnabled })}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                effects.echoEnabled ? 'bg-[#3B82F6] text-white' : 'bg-[#171A21] text-[#94A3B8]'
              }`}
            >
              {effects.echoEnabled ? 'On' : 'Off'}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#94A3B8]">Time</span>
                <span className="font-mono">{effects.echoDelayMs}ms</span>
              </div>
              <input
                type="range"
                min={50}
                max={750}
                step={10}
                value={effects.echoDelayMs}
                onChange={(e) => patch({ echoDelayMs: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-[#1F242E] rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#94A3B8]">Feedback</span>
                <span className="font-mono">{Math.round(effects.echoFeedback * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.75}
                step={0.01}
                value={effects.echoFeedback}
                onChange={(e) => patch({ echoFeedback: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-[#1F242E] rounded-lg"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#94A3B8]">Mix</span>
                <span className="font-mono">{Math.round(effects.echoMix * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.8}
                step={0.01}
                value={effects.echoMix}
                onChange={(e) => patch({ echoMix: parseFloat(e.target.value) })}
                className="w-full h-1.5 bg-[#1F242E] rounded-lg"
              />
            </div>
          </div>
        </section>

        {/* Reverb */}
        <section className="rounded-xl bg-[#111318] border border-[#232732] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium text-[#F1F5F9]">Studio Reverb</h3>
              <p className="text-xs text-[#94A3B8]">Convolved stereo room ambience send.</p>
            </div>
            <button
              onClick={() => patch({ reverbEnabled: !effects.reverbEnabled })}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                effects.reverbEnabled ? 'bg-[#3B82F6] text-white' : 'bg-[#171A21] text-[#94A3B8]'
              }`}
            >
              {effects.reverbEnabled ? 'On' : 'Off'}
            </button>
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-[#94A3B8]">Wet mix</span>
              <span className="font-mono text-[#E2E8F0]">{Math.round(effects.reverbMix * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={0.7}
              step={0.01}
              value={effects.reverbMix}
              onChange={(e) => patch({ reverbMix: parseFloat(e.target.value) })}
              className="w-full h-1.5 bg-[#1F242E] rounded-lg cursor-pointer"
            />
          </div>
        </section>
      </div>
    </div>
  );
};
