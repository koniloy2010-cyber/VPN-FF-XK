package com.sonicsync.pro.imo.engine

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import com.sonicsync.pro.imo.data.StudioProfileEntity

interface AudioEngine {
    val modeName: String
    fun start(profile: StudioProfileEntity): Boolean
    fun stop()
    fun updateProfile(profile: StudioProfileEntity)
    fun isRunning(): Boolean
    fun getDiagnostics(): String
}

class NonRootAudioEngine(
    private val context: Context,
    private val onLog: (level: String, tag: String, msg: String) -> Unit
) : AudioEngine {
    override val modeName: String = "Non-Root Engine (Android 15+ AAudio/Oboe)"

    private val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private var focusRequest: AudioFocusRequest? = null
    private var running = false

    override fun start(profile: StudioProfileEntity): Boolean {
        onLog("INFO", "NonRootEngine", "Requesting VOICE_COMMUNICATION audio focus for IMO path")
        requestVoiceFocus()

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val devices = audioManager.availableCommunicationDevices
            val preferred = devices.firstOrNull {
                it.type == AudioDeviceInfo.TYPE_USB_HEADSET ||
                    it.type == AudioDeviceInfo.TYPE_WIRED_HEADSET ||
                    it.type == AudioDeviceInfo.TYPE_BLE_HEADSET
            }
            if (preferred != null) {
                val ok = audioManager.setCommunicationDevice(preferred)
                onLog(
                    if (ok) "INFO" else "WARN",
                    "Routing",
                    "setCommunicationDevice(${preferred.productName}) -> $ok"
                )
            }
        }

        NativeAudioBridge.applyProfile(profile)
        val nativeOk = NativeAudioBridge.start(48000)
        running = nativeOk

        if (nativeOk) {
            onLog("INFO", "Oboe", "Started full-duplex 48kHz low-latency stream (latency ~${"%.1f".format(NativeAudioBridge.latencyMs())} ms)")
            onLog("WARN", "IMO-Boundary", "Android non-root sandboxing prevents direct hijacking of IMO's AudioRecord stream. Use USB-C OTG loopback or Root Mode for full system-level mic replacement.")
        } else {
            onLog("ERROR", "Oboe", "Failed to start native Oboe stream; verify RECORD_AUDIO permission and hardware availability.")
        }
        return nativeOk
    }

    override fun stop() {
        NativeAudioBridge.stop()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            audioManager.clearCommunicationDevice()
        }
        focusRequest?.let { audioManager.abandonAudioFocusRequest(it) }
        focusRequest = null
        running = false
        onLog("INFO", "NonRootEngine", "Stopped audio engine and released audio focus.")
    }

    override fun updateProfile(profile: StudioProfileEntity) {
        NativeAudioBridge.applyProfile(profile)
        onLog("INFO", "DSP", "Applied profile '${profile.name}' (IMO Optimized: ${profile.imoOptimized})")
    }

    override fun isRunning(): Boolean = running || NativeAudioBridge.isRunning()

    override fun getDiagnostics(): String {
        val devs = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            audioManager.availableCommunicationDevices.joinToString(", ") { "${it.productName} (type=${it.type})" }
        } else "Legacy routing API"
        return "Mode: $modeName | Native: ${NativeAudioBridge.isAvailable()} | Latency: ${"%.1f".format(NativeAudioBridge.latencyMs())} ms | CommDevices: $devs"
    }

    private fun requestVoiceFocus() {
        val attrs = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
            .build()
        val req = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_EXCLUSIVE)
            .setAudioAttributes(attrs)
            .setAcceptsDelayedFocusGain(false)
            .build()
        focusRequest = req
        audioManager.requestAudioFocus(req)
    }
}
