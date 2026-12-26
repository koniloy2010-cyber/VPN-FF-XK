package com.sonicsync.pro.imo.engine

import com.sonicsync.pro.imo.data.StudioProfileEntity

object NativeAudioBridge {
    private var loaded = false

    init {
        loaded = try {
            System.loadLibrary("sonicsync_audio")
            true
        } catch (_: UnsatisfiedLinkError) {
            false
        }
    }

    fun isAvailable(): Boolean = loaded

    fun start(sampleRate: Int, inputDeviceId: Int = 0, outputDeviceId: Int = 0): Boolean {
        if (!loaded) return false
        return nativeStart(sampleRate, inputDeviceId, outputDeviceId)
    }

    fun stop() {
        if (loaded) nativeStop()
    }

    fun isRunning(): Boolean = loaded && nativeIsRunning()
    fun peakLinear(): Float = if (loaded) nativeGetPeak() else 0f
    fun latencyMs(): Double = if (loaded) nativeGetLatencyMs() else 0.0

    fun applyProfile(profile: StudioProfileEntity) {
        if (!loaded) return
        nativeSetParams(
            profile.gateEnabled, profile.gateThresholdDb,
            profile.eqEnabled, profile.eq60Db, profile.eq230Db, profile.eq910Db, profile.eq3600Db, profile.eq12000Db,
            profile.compressorEnabled, profile.compressorThresholdDb, profile.compressorRatio,
            profile.echoEnabled, profile.echoDelayMs, profile.echoFeedback, profile.echoMix,
            profile.reverbEnabled, profile.reverbMix,
            profile.robotEnabled, profile.robotFreqHz,
            profile.pitchEnabled, profile.pitchSemitones,
            profile.masterGain
        )
    }

    private external fun nativeStart(sampleRate: Int, inputDeviceId: Int, outputDeviceId: Int): Boolean
    private external fun nativeStop()
    private external fun nativeIsRunning(): Boolean
    private external fun nativeGetPeak(): Float
    private external fun nativeGetLatencyMs(): Double
    private external fun nativeSetParams(
        gateEnabled: Boolean, gateThresholdDb: Float,
        eqEnabled: Boolean, eq60: Float, eq230: Float, eq910: Float, eq3600: Float, eq12000: Float,
        compEnabled: Boolean, compThreshDb: Float, compRatio: Float,
        echoEnabled: Boolean, echoDelayMs: Float, echoFb: Float, echoMix: Float,
        reverbEnabled: Boolean, reverbMix: Float,
        robotEnabled: Boolean, robotFreqHz: Float,
        pitchEnabled: Boolean, pitchSemitones: Float,
        masterGain: Float
    )
    external fun nativeProcessFloatBuffer(buffer: FloatArray, numFrames: Int, channels: Int)
}
