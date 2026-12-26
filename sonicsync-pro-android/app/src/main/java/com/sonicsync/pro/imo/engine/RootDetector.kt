package com.sonicsync.pro.imo.engine

import android.os.Build
import java.io.File
import java.util.concurrent.TimeUnit

enum class OperatingMode {
    ROOT_MODE,
    NON_ROOT_ANDROID_15_PLUS,
    ROOT_REQUIRED_BELOW_15
}

data class RootCheckResult(
    val isRooted: Boolean,
    val suBinaryPath: String?,
    val rootManager: String,
    val androidApiLevel: Int,
    val recommendedMode: OperatingMode,
    val summary: String
)

object RootDetector {
    private val commonSuPaths = listOf(
        "/system/bin/su",
        "/system/xbin/su",
        "/sbin/su",
        "/system/sd/xbin/su",
        "/system/bin/failsafe/su",
        "/data/local/su",
        "/data/local/bin/su",
        "/data/local/xbin/su",
        "/su/bin/su"
    )

    fun detect(): RootCheckResult {
        val foundPath = commonSuPaths.firstOrNull { File(it).exists() }
        val hasVerifiedSu = if (foundPath != null) verifySuCommand() else false
        val manager = when {
            File("/data/adb/ksu").exists() -> "KernelSU"
            File("/data/adb/ap").exists() -> "APatch"
            File("/data/adb/magisk").exists() -> "Magisk"
            hasVerifiedSu -> "Generic su"
            else -> "None"
        }

        val api = Build.VERSION.SDK_INT
        val mode = when {
            hasVerifiedSu -> OperatingMode.ROOT_MODE
            api >= 35 -> OperatingMode.NON_ROOT_ANDROID_15_PLUS
            else -> OperatingMode.ROOT_REQUIRED_BELOW_15
        }

        val summary = when (mode) {
            OperatingMode.ROOT_MODE -> "Root access verified via $manager. Deeper AudioFlinger / audio policy routing tools enabled."
            OperatingMode.NON_ROOT_ANDROID_15_PLUS -> "Android ${Build.VERSION.RELEASE} (API $api) Non-Root Mode active using Oboe/AAudio, MediaProjection capture, and AudioManager communication routing."
            OperatingMode.ROOT_REQUIRED_BELOW_15 -> "Android ${Build.VERSION.RELEASE} (API $api) detected without root. Full system-level IMO injection requires root on Android 14 and below."
        }

        return RootCheckResult(
            isRooted = hasVerifiedSu,
            suBinaryPath = foundPath,
            rootManager = manager,
            androidApiLevel = api,
            recommendedMode = mode,
            summary = summary
        )
    }

    private fun verifySuCommand(): Boolean {
        return try {
            val process = ProcessBuilder("su", "-c", "id")
                .redirectErrorStream(true)
                .start()
            val completed = process.waitFor(2, TimeUnit.SECONDS)
            if (!completed) {
                process.destroyForcibly()
                return false
            }
            val output = process.inputStream.bufferedReader().readText()
            process.exitValue() == 0 && output.contains("uid=0")
        } catch (_: Exception) {
            false
        }
    }
}
