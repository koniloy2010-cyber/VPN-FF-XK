#ifndef XKB_DSP_CORE_H
#define XKB_DSP_CORE_H

#include <vector>
#include <cmath>
#include <cstdint>

namespace XKB {

/**
 * High-performance real-time Audio DSP Core for Free Fire voice boosting,
 * sub-harmonic Grrr generation, 808 beat punch synthesis, and dynamic limiting.
 */
class AudioEngineCore {
public:
    AudioEngineCore(int sampleRate = 48000);
    ~AudioEngineCore();

    void setMicrophoneGain(float gainScale0To300);
    void setGrrrIntensity(float drive, float flutterSpeed);
    void set30000XOverdrive(bool enabled, float scale);
    void setDeepBassBoost(float bassPercent);
    void setHighPitchGrit(float gritPercent);

    // Process a block of real-time audio samples
    void processAudioBlock(float* inBuffer, float* outBuffer, int numSamples);

private:
    int m_sampleRate;
    float m_micGain;
    float m_grrrDrive;
    float m_grrrSpeed;
    bool m_30000xEnabled;
    float m_30000xScale;
    float m_bassBoost;
    float m_gritBoost;

    // Oscillator phases
    double m_grrrPhase;
    double m_lfoPhase;
    double m_subPhase;
    int64_t m_sampleCounter;

    // Biquad filter states
    float m_bassZ1, m_bassZ2;
    float m_presenceZ1, m_presenceZ2;

    float applyWaveShaper(float sample, float drive);
    float applyBiquadLowShelf(float sample, float boostDb);
    float applyBiquadPeak(float sample, float centerFreq, float gainDb);
};

} // namespace XKB

#endif // XKB_DSP_CORE_H
