#include <jni.h>
#include <oboe/Oboe.h>
#include <algorithm>
#include <memory>
#include <atomic>
#include <cmath>
#include <vector>
#include "dsp_chain.h"

namespace {

class SonicSyncOboeEngine : public oboe::AudioStreamDataCallback {
public:
    bool start(int32_t sampleRate, int32_t inputDeviceId, int32_t outputDeviceId) {
        stop();
        sampleRate_ = sampleRate;
        dsp_.prepare(static_cast<float>(sampleRate));

        oboe::AudioStreamBuilder inBuilder;
        inBuilder.setDirection(oboe::Direction::Input)
            ->setPerformanceMode(oboe::PerformanceMode::LowLatency)
            ->setSharingMode(oboe::SharingMode::Shared)
            ->setFormat(oboe::AudioFormat::Float)
            ->setChannelCount(oboe::ChannelCount::Mono)
            ->setSampleRate(sampleRate)
            ->setInputPreset(oboe::InputPreset::VoiceCommunication);
        if (inputDeviceId > 0) inBuilder.setDeviceId(inputDeviceId);

        oboe::AudioStreamBuilder outBuilder;
        outBuilder.setDirection(oboe::Direction::Output)
            ->setPerformanceMode(oboe::PerformanceMode::LowLatency)
            ->setSharingMode(oboe::SharingMode::Shared)
            ->setFormat(oboe::AudioFormat::Float)
            ->setChannelCount(oboe::ChannelCount::Mono)
            ->setSampleRate(sampleRate)
            ->setUsage(oboe::Usage::VoiceCommunication)
            ->setContentType(oboe::ContentType::Speech)
            ->setDataCallback(this);
        if (outputDeviceId > 0) outBuilder.setDeviceId(outputDeviceId);

        auto resIn = inBuilder.openStream(inputStream_);
        if (resIn != oboe::Result::OK) {
            return false;
        }
        auto resOut = outBuilder.openStream(outputStream_);
        if (resOut != oboe::Result::OK) {
            stop();
            return false;
        }

        const int32_t burst = outputStream_->getFramesPerBurst();
        outputStream_->setBufferSizeInFrames(burst * 2);
        inputScratch_.assign(std::max(1024, burst * 8), 0.0f);

        running_.store(true);
        if (inputStream_->requestStart() != oboe::Result::OK ||
            outputStream_->requestStart() != oboe::Result::OK) {
            stop();
            return false;
        }
        return true;
    }

    void stop() {
        running_.store(false);
        if (outputStream_) {
            outputStream_->stop();
            outputStream_->close();
            outputStream_.reset();
        }
        if (inputStream_) {
            inputStream_->stop();
            inputStream_->close();
            inputStream_.reset();
        }
        dsp_.reset();
    }

    oboe::DataCallbackResult onAudioReady(oboe::AudioStream*, void* audioData, int32_t numFrames) override {
        auto* out = static_cast<float*>(audioData);
        if (!running_.load(std::memory_order_relaxed) || !inputStream_) {
            std::fill(out, out + numFrames, 0.0f);
            return oboe::DataCallbackResult::Continue;
        }

        if (static_cast<size_t>(numFrames) > inputScratch_.size()) {
            std::fill(out, out + numFrames, 0.0f);
            return oboe::DataCallbackResult::Continue;
        }

        auto result = inputStream_->read(inputScratch_.data(), numFrames, 0);
        const int32_t framesRead = (result == oboe::Result::OK) ? result.value() : 0;
        for (int32_t i = 0; i < numFrames; ++i) {
            out[i] = (i < framesRead) ? inputScratch_[i] : 0.0f;
        }

        dsp_.processBuffer(out, numFrames, 1);
        return oboe::DataCallbackResult::Continue;
    }

    sonicsync::DspChain& dsp() { return dsp_; }
    bool isRunning() const { return running_.load(std::memory_order_relaxed); }

    double measuredLatencyMs() const {
        if (!outputStream_) return 0.0;
        auto res = outputStream_->calculateLatencyMillis();
        return (res == oboe::Result::OK) ? res.value() : 0.0;
    }

private:
    int32_t sampleRate_ = 48000;
    std::shared_ptr<oboe::AudioStream> inputStream_;
    std::shared_ptr<oboe::AudioStream> outputStream_;
    std::vector<float> inputScratch_;
    sonicsync::DspChain dsp_;
    std::atomic<bool> running_{false};
};

SonicSyncOboeEngine gEngine;

}  // namespace

extern "C" {

JNIEXPORT jboolean JNICALL
Java_com_sonicsync_pro_imo_engine_NativeAudioBridge_nativeStart(
    JNIEnv*, jobject, jint sampleRate, jint inputDeviceId, jint outputDeviceId) {
    return gEngine.start(sampleRate, inputDeviceId, outputDeviceId) ? JNI_TRUE : JNI_FALSE;
}

JNIEXPORT void JNICALL
Java_com_sonicsync_pro_imo_engine_NativeAudioBridge_nativeStop(JNIEnv*, jobject) {
    gEngine.stop();
}

JNIEXPORT jboolean JNICALL
Java_com_sonicsync_pro_imo_engine_NativeAudioBridge_nativeIsRunning(JNIEnv*, jobject) {
    return gEngine.isRunning() ? JNI_TRUE : JNI_FALSE;
}

JNIEXPORT jfloat JNICALL
Java_com_sonicsync_pro_imo_engine_NativeAudioBridge_nativeGetPeak(JNIEnv*, jobject) {
    return gEngine.dsp().lastPeakLinear();
}

JNIEXPORT jdouble JNICALL
Java_com_sonicsync_pro_imo_engine_NativeAudioBridge_nativeGetLatencyMs(JNIEnv*, jobject) {
    return gEngine.measuredLatencyMs();
}

JNIEXPORT void JNICALL
Java_com_sonicsync_pro_imo_engine_NativeAudioBridge_nativeSetParams(
    JNIEnv*, jobject,
    jboolean gateEnabled, jfloat gateThresholdDb,
    jboolean eqEnabled, jfloat eq60, jfloat eq230, jfloat eq910, jfloat eq3600, jfloat eq12000,
    jboolean compEnabled, jfloat compThreshDb, jfloat compRatio,
    jboolean echoEnabled, jfloat echoDelayMs, jfloat echoFb, jfloat echoMix,
    jboolean reverbEnabled, jfloat reverbMix,
    jboolean robotEnabled, jfloat robotFreqHz,
    jboolean pitchEnabled, jfloat pitchSemitones,
    jfloat masterGain) {
    auto& p = gEngine.dsp().params();
    p.gateEnabled.store(gateEnabled == JNI_TRUE);
    p.gateThresholdDb.store(gateThresholdDb);
    p.eqEnabled.store(eqEnabled == JNI_TRUE);
    p.eq60Db.store(eq60);
    p.eq230Db.store(eq230);
    p.eq910Db.store(eq910);
    p.eq3600Db.store(eq3600);
    p.eq12000Db.store(eq12000);
    p.compressorEnabled.store(compEnabled == JNI_TRUE);
    p.compressorThresholdDb.store(compThreshDb);
    p.compressorRatio.store(compRatio);
    p.echoEnabled.store(echoEnabled == JNI_TRUE);
    p.echoDelayMs.store(echoDelayMs);
    p.echoFeedback.store(echoFb);
    p.echoMix.store(echoMix);
    p.reverbEnabled.store(reverbEnabled == JNI_TRUE);
    p.reverbMix.store(reverbMix);
    p.robotEnabled.store(robotEnabled == JNI_TRUE);
    p.robotFreqHz.store(robotFreqHz);
    p.pitchEnabled.store(pitchEnabled == JNI_TRUE);
    p.pitchSemitones.store(pitchSemitones);
    p.masterGain.store(masterGain);
}

JNIEXPORT void JNICALL
Java_com_sonicsync_pro_imo_engine_NativeAudioBridge_nativeProcessFloatBuffer(
    JNIEnv* env, jobject, jfloatArray buffer, jint numFrames, jint channels) {
    if (!buffer || numFrames <= 0) return;
    jfloat* data = env->GetFloatArrayElements(buffer, nullptr);
    if (data) {
        gEngine.dsp().processBuffer(data, numFrames, channels);
        env->ReleaseFloatArrayElements(buffer, data, 0);
    }
}

}  // extern "C"
