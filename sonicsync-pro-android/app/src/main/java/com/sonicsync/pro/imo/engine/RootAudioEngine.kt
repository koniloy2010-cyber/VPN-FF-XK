package com.sonicsync.pro.imo.engine

import android.content.Context
import com.sonicsync.pro.imo.data.StudioProfileEntity
import java.util.concurrent.TimeUnit

class RootAudioEngine(
    private val context: Context,
    private val onLog: (level: String, tag: String, msg: String) -> Unit
) : AudioEngine {
    override val modeName: String = "Root Mode (AudioFlinger / Policy Bridge)"

    private val baseEngine = NonRootAudioEngine(context, onLog)
    private var lastAudioFlingerSummary: String = "Not queried yet"

    override fun start(profile: StudioProfileEntity): Boolean {
        onLog("INFO", "RootEngine", "Inspecting AudioFlinger and AudioPolicyService via su...")
        val flinger = runSu("dumpsys media.audio_flinger | head -n 45")
        val policy = runSu("dumpsys media.audio_policy | head -n 35")
        lastAudioFlingerSummary = if (flinger.isNotBlank()) {
            "AudioFlinger lines=${flinger.lines().size}, AudioPolicy lines=${policy.lines().size}"
        } else {
            "Unable to read dumpsys output"
        }
        onLog("INFO", "AudioFlinger", lastAudioFlingerSummary)

        // Inspect existing policy XML files safely (read-only audit before any Magisk overlay)
        val xmlFiles = runSu("ls /vendor/etc/audio_policy*.xml /system/etc/audio_policy*.xml 2>/dev/null")
        if (xmlFiles.isNotBlank()) {
            onLog("INFO", "AudioPolicy", "Detected policy files: ${xmlFiles.replace("\n", ", ")}")
        }

        // Start low-latency Oboe/AAudio DSP core
        val started = baseEngine.start(profile)
        if (started) {
            onLog("INFO", "RootEngine", "Root mode active. Use the built-in Magisk policy overlay export to safely enable virtual mix/submix capture routing for IMO without modifying /system directly.")
        }
        return started
    }

    override fun stop() {
        baseEngine.stop()
        onLog("INFO", "RootEngine", "Root engine stopped cleanly.")
    }

    override fun updateProfile(profile: StudioProfileEntity) {
        baseEngine.updateProfile(profile)
    }

    override fun isRunning(): Boolean = baseEngine.isRunning()

    override fun getDiagnostics(): String {
        return "Mode: $modeName | $lastAudioFlingerSummary | ${baseEngine.getDiagnostics()}"
    }

    fun inspectImoAudioTrack(): String {
        val out = runSu("dumpsys media.audio_flinger | grep -iE 'imo|input|record|mix' | head -n 25")
        return if (out.isBlank()) "No active IMO audio streams detected in AudioFlinger." else out
    }

    private fun runSu(command: String): String {
        return try {
            val process = ProcessBuilder("su", "-c", command)
                .redirectErrorStream(true)
                .start()
            val finished = process.waitFor(3, TimeUnit.SECONDS)
            if (!finished) {
                process.destroyForcibly()
                return ""
            }
            process.inputStream.bufferedReader().readText().trim()
        } catch (_: Exception) {
            ""
        }
    }
}
