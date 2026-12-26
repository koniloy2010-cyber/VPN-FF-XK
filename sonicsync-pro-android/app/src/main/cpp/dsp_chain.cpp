#include "dsp_chain.h"

#include <algorithm>
#include <cmath>

namespace sonicsync {

namespace {
constexpr float kPi = 3.14159265358979323846f;
constexpr float kTwoPi = 2.0f * kPi;

inline float dbToLinear(float db) {
    return std::pow(10.0f, db / 20.0f);
}

inline float softLimit(float x) {
    constexpr float kCeiling = 0.96f;
    if (std::fabs(x) <= 0.80f) return x;
    return kCeiling * std::tanh(x / kCeiling);
}
}  // namespace

void Biquad::configure(Type type, float freqHz, float sampleRate, float q, float gainDb) {
    const float omega = kTwoPi * std::clamp(freqHz, 20.0f, sampleRate * 0.45f) / sampleRate;
    const float sn = std::sin(omega);
    const float cs = std::cos(omega);
    const float alpha = sn / (2.0f * std::max(0.1f, q));
    const float a = std::pow(10.0f, gainDb / 40.0f);
    float a0 = 1.0f;

    switch (type) {
        case Type::HighPass:
            b0_ = (1.0f + cs) * 0.5f;
            b1_ = -(1.0f + cs);
            b2_ = (1.0f + cs) * 0.5f;
            a0 = 1.0f + alpha;
            a1_ = -2.0f * cs;
            a2_ = 1.0f - alpha;
            break;
        case Type::LowPass:
            b0_ = (1.0f - cs) * 0.5f;
            b1_ = 1.0f - cs;
            b2_ = (1.0f - cs) * 0.5f;
            a0 = 1.0f + alpha;
            a1_ = -2.0f * cs;
            a2_ = 1.0f - alpha;
            break;
        case Type::Peaking:
            b0_ = 1.0f + alpha * a;
            b1_ = -2.0f * cs;
            b2_ = 1.0f - alpha * a;
            a0 = 1.0f + alpha / a;
            a1_ = -2.0f * cs;
            a2_ = 1.0f - alpha / a;
            break;
        case Type::LowShelf: {
            const float sqrtA2Alpha = 2.0f * std::sqrt(a) * alpha;
            b0_ = a * ((a + 1.0f) - (a - 1.0f) * cs + sqrtA2Alpha);
            b1_ = 2.0f * a * ((a - 1.0f) - (a + 1.0f) * cs);
            b2_ = a * ((a + 1.0f) - (a - 1.0f) * cs - sqrtA2Alpha);
            a0 = (a + 1.0f) + (a - 1.0f) * cs + sqrtA2Alpha;
            a1_ = -2.0f * ((a - 1.0f) + (a + 1.0f) * cs);
            a2_ = (a + 1.0f) + (a - 1.0f) * cs - sqrtA2Alpha;
            break;
        }
        case Type::HighShelf: {
            const float sqrtA2Alpha = 2.0f * std::sqrt(a) * alpha;
            b0_ = a * ((a + 1.0f) + (a - 1.0f) * cs + sqrtA2Alpha);
            b1_ = -2.0f * a * ((a - 1.0f) + (a + 1.0f) * cs);
            b2_ = a * ((a + 1.0f) + (a - 1.0f) * cs - sqrtA2Alpha);
            a0 = (a + 1.0f) - (a - 1.0f) * cs + sqrtA2Alpha;
            a1_ = 2.0f * ((a - 1.0f) - (a + 1.0f) * cs);
            a2_ = (a + 1.0f) - (a - 1.0f) * cs - sqrtA2Alpha;
            break;
        }
    }

    b0_ /= a0;
    b1_ /= a0;
    b2_ /= a0;
    a1_ /= a0;
    a2_ /= a0;
}

float Biquad::process(float x) {
    const float y = b0_ * x + z1_;
    z1_ = b1_ * x - a1_ * y + z2_;
    z2_ = b2_ * x - a2_ * y;
    return y;
}

void Biquad::reset() {
    z1_ = 0.0f;
    z2_ = 0.0f;
}

void DspChain::prepare(float sampleRate) {
    sampleRate_ = std::max(8000.0f, sampleRate);
    echoBuffer_.assign(static_cast<size_t>(sampleRate_ * 1.2f), 0.0f);
    echoWriteIndex_ = 0;

    // Schroeder-style parallel comb network sized to sample rate
    constexpr std::array<float, 4> kCombMs{29.7f, 37.1f, 41.1f, 43.7f};
    for (size_t i = 0; i < 4; ++i) {
        const size_t size = std::max<size_t>(64, static_cast<size_t>(sampleRate_ * kCombMs[i] / 1000.0f));
        combBuffers_[i].assign(size, 0.0f);
        combIndices_[i] = 0;
        combFilters_[i] = 0.0f;
    }

    pitchBuffer_.assign(static_cast<size_t>(sampleRate_ * 0.08f), 0.0f);
    pitchWriteIndex_ = 0;
    pitchReadPhase_ = 0.0f;

    updateFilters();
}

void DspChain::updateFilters() {
    hpf_.configure(Biquad::Type::HighPass, 80.0f, sampleRate_, 0.707f, 0.0f);
    echoDamp_.configure(Biquad::Type::LowPass, 3400.0f, sampleRate_, 0.707f, 0.0f);
    eqBands_[0].configure(Biquad::Type::LowShelf, 60.0f, sampleRate_, 0.7f, params_.eq60Db.load());
    eqBands_[1].configure(Biquad::Type::Peaking, 230.0f, sampleRate_, 1.2f, params_.eq230Db.load());
    eqBands_[2].configure(Biquad::Type::Peaking, 910.0f, sampleRate_, 1.2f, params_.eq910Db.load());
    eqBands_[3].configure(Biquad::Type::Peaking, 3600.0f, sampleRate_, 1.3f, params_.eq3600Db.load());
    eqBands_[4].configure(Biquad::Type::HighShelf, 12000.0f, sampleRate_, 0.7f, params_.eq12000Db.load());
}

void DspChain::reset() {
    hpf_.reset();
    echoDamp_.reset();
    for (auto& band : eqBands_) band.reset();
    std::fill(echoBuffer_.begin(), echoBuffer_.end(), 0.0f);
    for (auto& buf : combBuffers_) std::fill(buf.begin(), buf.end(), 0.0f);
    std::fill(pitchBuffer_.begin(), pitchBuffer_.end(), 0.0f);
    gateEnvelope_ = 0.0f;
    compEnvelope_ = 0.0f;
    lastPeak_.store(0.0f, std::memory_order_relaxed);
}

float DspChain::processSample(float input) {
    float x = hpf_.process(input);

    // 1. Noise Gate
    if (params_.gateEnabled.load(std::memory_order_relaxed)) {
        const float absX = std::fabs(x);
        gateEnvelope_ = (absX > gateEnvelope_) ? (0.15f * absX + 0.85f * gateEnvelope_) : (gateEnvelope_ * 0.9985f);
        const float thresh = dbToLinear(params_.gateThresholdDb.load(std::memory_order_relaxed));
        const float gateGain = (gateEnvelope_ >= thresh) ? 1.0f : std::clamp(gateEnvelope_ / std::max(1e-5f, thresh), 0.0f, 1.0f);
        x *= gateGain;
    }

    // 2. Pitch Shift (dual-tap Hann-windowed delay line)
    if (params_.pitchEnabled.load(std::memory_order_relaxed) && !pitchBuffer_.empty()) {
        const float semitones = std::clamp(params_.pitchSemitones.load(std::memory_order_relaxed), -12.0f, 12.0f);
        const float ratio = std::pow(2.0f, semitones / 12.0f);
        const size_t n = pitchBuffer_.size();
        pitchBuffer_[pitchWriteIndex_] = x;

        const float slope = 1.0f - ratio;
        pitchReadPhase_ += slope / static_cast<float>(n);
        if (pitchReadPhase_ >= 1.0f) pitchReadPhase_ -= 1.0f;
        if (pitchReadPhase_ < 0.0f) pitchReadPhase_ += 1.0f;

        auto readTap = [&](float phase) -> float {
            const float offset = phase * static_cast<float>(n - 1);
            const float readPos = std::fmod(static_cast<float>(pitchWriteIndex_) - offset + static_cast<float>(n), static_cast<float>(n));
            const size_t idx0 = static_cast<size_t>(readPos);
            const size_t idx1 = (idx0 + 1) % n;
            const float frac = readPos - static_cast<float>(idx0);
            const float sample = pitchBuffer_[idx0] * (1.0f - frac) + pitchBuffer_[idx1] * frac;
            const float window = 0.5f - 0.5f * std::cos(kTwoPi * phase);
            return sample * window;
        };

        const float p1 = pitchReadPhase_;
        const float p2 = std::fmod(pitchReadPhase_ + 0.5f, 1.0f);
        x = readTap(p1) + readTap(p2);
        pitchWriteIndex_ = (pitchWriteIndex_ + 1) % n;
    }

    // 3. Robot Ring Modulator
    if (params_.robotEnabled.load(std::memory_order_relaxed)) {
        const float freq = std::clamp(params_.robotFreqHz.load(std::memory_order_relaxed), 30.0f, 400.0f);
        robotPhase_ += kTwoPi * freq / sampleRate_;
        if (robotPhase_ > kTwoPi) robotPhase_ -= kTwoPi;
        const float carrier = std::sin(robotPhase_);
        x = x * 0.25f + (x * carrier) * 0.75f;
    }

    // 4. 5-Band Equalizer
    if (params_.eqEnabled.load(std::memory_order_relaxed)) {
        for (auto& band : eqBands_) {
            x = band.process(x);
        }
    }

    // 5. Dynamic Compressor
    if (params_.compressorEnabled.load(std::memory_order_relaxed)) {
        const float absX = std::fabs(x);
        compEnvelope_ = (absX > compEnvelope_) ? (0.04f * absX + 0.96f * compEnvelope_) : (compEnvelope_ * 0.9992f);
        const float threshDb = params_.compressorThresholdDb.load(std::memory_order_relaxed);
        const float ratio = std::max(1.0f, params_.compressorRatio.load(std::memory_order_relaxed));
        const float envDb = 20.0f * std::log10(std::max(1e-6f, compEnvelope_));
        if (envDb > threshDb) {
            const float gainDb = (threshDb - envDb) * (1.0f - 1.0f / ratio);
            x *= dbToLinear(gainDb);
        }
    }

    // 6. Echo / Delay with high-frequency damping
    if (params_.echoEnabled.load(std::memory_order_relaxed) && !echoBuffer_.empty()) {
        const float delayMs = std::clamp(params_.echoDelayMs.load(std::memory_order_relaxed), 40.0f, 950.0f);
        const size_t delaySamples = std::min(echoBuffer_.size() - 1, static_cast<size_t>(sampleRate_ * delayMs / 1000.0f));
        const size_t readIdx = (echoWriteIndex_ + echoBuffer_.size() - delaySamples) % echoBuffer_.size();
        const float delayed = echoDamp_.process(echoBuffer_[readIdx]);
        const float fb = std::clamp(params_.echoFeedback.load(std::memory_order_relaxed), 0.0f, 0.78f);
        echoBuffer_[echoWriteIndex_] = x + delayed * fb;
        echoWriteIndex_ = (echoWriteIndex_ + 1) % echoBuffer_.size();
        const float mix = std::clamp(params_.echoMix.load(std::memory_order_relaxed), 0.0f, 0.85f);
        x = x * (1.0f - mix * 0.35f) + delayed * mix;
    }

    // 7. Reverb (4-comb Schroeder room)
    if (params_.reverbEnabled.load(std::memory_order_relaxed)) {
        float wet = 0.0f;
        for (size_t i = 0; i < 4; ++i) {
            auto& buf = combBuffers_[i];
            if (buf.empty()) continue;
            const size_t idx = combIndices_[i];
            const float out = buf[idx];
            combFilters_[i] = out * 0.78f + combFilters_[i] * 0.22f;
            buf[idx] = x + combFilters_[i] * 0.74f;
            combIndices_[i] = (idx + 1) % buf.size();
            wet += out;
        }
        wet *= 0.25f;
        const float mix = std::clamp(params_.reverbMix.load(std::memory_order_relaxed), 0.0f, 0.8f);
        x = x * (1.0f - mix * 0.4f) + wet * mix;
    }

    // 8. Master Gain + Anti-Clipping Soft Limiter
    return softLimit(x * params_.masterGain.load(std::memory_order_relaxed));
}

void DspChain::processBuffer(float* frames, int32_t numFrames, int32_t channels) {
    filterRefreshCounter_ += numFrames;
    if (filterRefreshCounter_ >= 4096) {
        updateFilters();
        filterRefreshCounter_ = 0;
    }

    float peak = 0.0f;
    for (int32_t i = 0; i < numFrames; ++i) {
        float mono = 0.0f;
        for (int32_t c = 0; c < channels; ++c) {
            mono += frames[i * channels + c];
        }
        mono /= static_cast<float>(std::max(1, channels));
        const float processed = processSample(mono);
        peak = std::max(peak, std::fabs(processed));
        for (int32_t c = 0; c < channels; ++c) {
            frames[i * channels + c] = processed;
        }
    }
    lastPeak_.store(peak, std::memory_order_relaxed);
}

}  // namespace sonicsync
