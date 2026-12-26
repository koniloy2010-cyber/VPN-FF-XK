#pragma once

#include <array>
#include <atomic>
#include <cstddef>
#include <cstdint>
#include <vector>

namespace sonicsync {

struct DspParameters {
    std::atomic<bool> gateEnabled{true};
    std::atomic<float> gateThresholdDb{-42.0f};
    std::atomic<bool> eqEnabled{true};
    std::atomic<float> eq60Db{0.0f};
    std::atomic<float> eq230Db{0.0f};
    std::atomic<float> eq910Db{0.0f};
    std::atomic<float> eq3600Db{2.5f};
    std::atomic<float> eq12000Db{1.5f};
    std::atomic<bool> compressorEnabled{true};
    std::atomic<float> compressorThresholdDb{-18.0f};
    std::atomic<float> compressorRatio{3.5f};
    std::atomic<bool> echoEnabled{false};
    std::atomic<float> echoDelayMs{220.0f};
    std::atomic<float> echoFeedback{0.28f};
    std::atomic<float> echoMix{0.20f};
    std::atomic<bool> reverbEnabled{false};
    std::atomic<float> reverbMix{0.18f};
    std::atomic<bool> robotEnabled{false};
    std::atomic<float> robotFreqHz{95.0f};
    std::atomic<bool> pitchEnabled{false};
    std::atomic<float> pitchSemitones{0.0f};
    std::atomic<float> masterGain{1.0f};
};

class Biquad {
public:
    enum class Type { HighPass, Peaking, LowShelf, HighShelf, LowPass };
    void configure(Type type, float freqHz, float sampleRate, float q, float gainDb);
    float process(float x);
    void reset();

private:
    float b0_ = 1.0f, b1_ = 0.0f, b2_ = 0.0f;
    float a1_ = 0.0f, a2_ = 0.0f;
    float z1_ = 0.0f, z2_ = 0.0f;
};

class DspChain {
public:
    void prepare(float sampleRate);
    void updateFilters();
    float processSample(float input);
    void processBuffer(float* frames, int32_t numFrames, int32_t channels);
    void reset();

    DspParameters& params() { return params_; }
    float lastPeakLinear() const { return lastPeak_.load(std::memory_order_relaxed); }

private:
    float sampleRate_ = 48000.0f;
    DspParameters params_;

    Biquad hpf_;
    std::array<Biquad, 5> eqBands_;
    Biquad echoDamp_;

    float gateEnvelope_ = 0.0f;
    float compEnvelope_ = 0.0f;
    float robotPhase_ = 0.0f;

    // Lock-free preallocated delay lines (allocated only in prepare())
    std::vector<float> echoBuffer_;
    size_t echoWriteIndex_ = 0;

    std::array<std::vector<float>, 4> combBuffers_;
    std::array<size_t, 4> combIndices_{};
    std::array<float, 4> combFilters_{};

    std::vector<float> pitchBuffer_;
    size_t pitchWriteIndex_ = 0;
    float pitchReadPhase_ = 0.0f;

    std::atomic<float> lastPeak_{0.0f};
    int32_t filterRefreshCounter_ = 0;
};

}  // namespace sonicsync
