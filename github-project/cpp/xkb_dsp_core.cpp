#include "xkb_dsp_core.h"
#include <algorithm>

namespace XKB {

AudioEngineCore::AudioEngineCore(int sampleRate)
    : m_sampleRate(sampleRate),
      m_micGain(1.8f),
      m_grrrDrive(45.0f),
      m_grrrSpeed(12.0f),
      m_30000xEnabled(true),
      m_30000xScale(30000.0f),
      m_bassBoost(65.0f),
      m_gritBoost(60.0f),
      m_grrrPhase(0.0),
      m_lfoPhase(0.0),
      m_subPhase(0.0),
      m_sampleCounter(0),
      m_bassZ1(0.0f),
      m_bassZ2(0.0f),
      m_presenceZ1(0.0f),
      m_presenceZ2(0.0f) {}

AudioEngineCore::~AudioEngineCore() {}

void AudioEngineCore::setMicrophoneGain(float gainScale0To300) {
    if (gainScale0To300 <= 100.0f) {
        m_micGain = gainScale0To300 / 100.0f;
    } else {
        m_micGain = 1.0f + ((gainScale0To300 - 100.0f) / 200.0f) * 4.0f; // up to 5.0X
    }
}

void AudioEngineCore::setGrrrIntensity(float drive, float flutterSpeed) {
    m_grrrDrive = std::clamp(drive, 10.0f, 150.0f);
    m_grrrSpeed = std::clamp(flutterSpeed, 4.0f, 25.0f);
}

void AudioEngineCore::set30000XOverdrive(bool enabled, float scale) {
    m_30000xEnabled = enabled;
    m_30000xScale = std::clamp(scale, 1000.0f, 30000.0f);
}

void AudioEngineCore::setDeepBassBoost(float bassPercent) {
    m_bassBoost = std::clamp(bassPercent, 0.0f, 100.0f);
}

void AudioEngineCore::setHighPitchGrit(float gritPercent) {
    m_gritBoost = std::clamp(gritPercent, 0.0f, 100.0f);
}

float AudioEngineCore::applyWaveShaper(float sample, float drive) {
    float k = drive;
    float x = std::clamp(sample, -1.0f, 1.0f);
    // Non-linear sigmoid saturation curve for authentic Grrr rasp
    float y = ((3.0f + k) * x * 20.0f * (3.14159265f / 180.0f)) / (3.14159265f + k * std::abs(x));
    return std::clamp(y, -1.0f, 1.0f);
}

void AudioEngineCore::processAudioBlock(float* inBuffer, float* outBuffer, int numSamples) {
    const double twoPi = 2.0 * 3.14159265358979323846;

    for (int i = 0; i < numSamples; i++) {
        m_sampleCounter++;

        // 1. Motorized LFO Flutter for Grrr Sound
        double lfo = std::sin(m_lfoPhase);
        m_lfoPhase += (twoPi * m_grrrSpeed) / m_sampleRate;
        if (m_lfoPhase > twoPi) m_lfoPhase -= twoPi;

        // Carrier frequency (54 Hz with LFO modulation)
        double instFreq = 54.0 + (lfo * 22.0);
        double rawSaw = (2.0 * (m_grrrPhase / twoPi)) - 1.0;
        m_grrrPhase += (twoPi * instFreq) / m_sampleRate;
        if (m_grrrPhase > twoPi) m_grrrPhase -= twoPi;

        // Sub octave (27 Hz)
        double subTriangle = (4.0 * std::abs((float)(m_subPhase / twoPi) - 0.5f)) - 1.0;
        m_subPhase += (twoPi * (instFreq * 0.5)) / m_sampleRate;
        if (m_subPhase > twoPi) m_subPhase -= twoPi;

        // Grrr growl waveform with wave-shaping
        float grrrSignal = applyWaveShaper((float)(rawSaw * 0.65 + subTriangle * 0.4), m_grrrDrive);

        // 2. 808 Sub Kick Pulse (Quarter note at 120 BPM = every 24000 samples @ 48kHz)
        float beatPulse = 0.0f;
        int64_t stepSample = m_sampleCounter % 24000;
        if (stepSample < 4500) {
            float decay = 1.0f - ((float)stepSample / 4500.0f);
            float kickHz = 150.0f * std::exp(-stepSample * 0.0012f);
            beatPulse = (float)std::sin((stepSample * twoPi * kickHz) / m_sampleRate) * decay * 0.85f;
        }

        // 3. Microphone Input Amplification
        float vocalInput = inBuffer ? inBuffer[i] : 0.0f;
        float amplifiedVocal = vocalInput * m_micGain;

        // 4. Extreme 30,000X Overdrive Mode
        float finalBoost = 1.0f;
        if (m_30000xEnabled) {
            finalBoost = 1.0f + std::log10(m_30000xScale) * 3.8f;
        }

        // 5. Signal Summation
        float mixed = (amplifiedVocal + (grrrSignal * 0.55f) + beatPulse) * finalBoost;

        // 6. Hyperbolic Tangent Safe Brickwall Soft-Limiter
        // Guarantees zero digital clipping and smooth analog tube warmth
        float safeOutput = std::tanh(mixed * 0.65f);

        outBuffer[i] = safeOutput;
    }
}

} // namespace XKB
