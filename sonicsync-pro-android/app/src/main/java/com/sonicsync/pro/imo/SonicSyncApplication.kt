package com.sonicsync.pro.imo

import android.app.Application
import com.sonicsync.pro.imo.data.AppDatabase
import com.sonicsync.pro.imo.data.RoutingLogEntity
import com.sonicsync.pro.imo.data.StudioProfileEntity
import com.sonicsync.pro.imo.engine.AudioEngine
import com.sonicsync.pro.imo.engine.NonRootAudioEngine
import com.sonicsync.pro.imo.engine.OperatingMode
import com.sonicsync.pro.imo.engine.RootAudioEngine
import com.sonicsync.pro.imo.engine.RootCheckResult
import com.sonicsync.pro.imo.engine.RootDetector
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

class SonicSyncApplication : Application() {
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    lateinit var database: AppDatabase
        private set
    lateinit var rootCheck: RootCheckResult
        private set
    lateinit var audioEngine: AudioEngine
        private set

    private val _engineRunning = MutableStateFlow(false)
    val engineRunning: StateFlow<Boolean> = _engineRunning.asStateFlow()

    private val _currentProfile = MutableStateFlow(defaultImoProfile())
    val currentProfile: StateFlow<StudioProfileEntity> = _currentProfile.asStateFlow()

    val activeModeLabel: String
        get() = when (rootCheck.recommendedMode) {
            OperatingMode.ROOT_MODE -> "Root Mode (${rootCheck.rootManager})"
            OperatingMode.NON_ROOT_ANDROID_15_PLUS -> "Non-Root (Android 15+)"
            OperatingMode.ROOT_REQUIRED_BELOW_15 -> "Root Required (API ${rootCheck.androidApiLevel})"
        }

    val activeModeShort: String
        get() = if (rootCheck.isRooted) "ROOT" else "NON-ROOT"

    override fun onCreate() {
        super.onCreate()
        database = AppDatabase.get(this)
        rootCheck = RootDetector.detect()
        val logger: (String, String, String) -> Unit = { level, tag, msg -> logEvent(level, tag, msg) }
        audioEngine = if (rootCheck.isRooted) {
            RootAudioEngine(this, logger)
        } else {
            NonRootAudioEngine(this, logger)
        }
        logEvent("INFO", "Startup", rootCheck.summary)
        scope.launch {
            database.studioProfileDao().upsert(defaultImoProfile())
        }
    }

    fun startAudioEngine(): Boolean {
        val ok = audioEngine.start(_currentProfile.value)
        _engineRunning.value = ok
        return ok
    }

    fun stopAudioEngine() {
        audioEngine.stop()
        _engineRunning.value = false
    }

    fun applyProfile(profile: StudioProfileEntity) {
        _currentProfile.value = profile
        audioEngine.updateProfile(profile)
    }

    fun applyImoOptimized() {
        applyProfile(defaultImoProfile())
    }

    fun updateMasterGain(gain: Float) {
        val next = _currentProfile.value.copy(masterGain = gain.coerceIn(0f, 1.5f))
        applyProfile(next)
    }

    fun logEvent(level: String, tag: String, message: String) {
        val mode = if (rootCheck.isRooted) "ROOT" else "NON_ROOT"
        scope.launch {
            database.routingLogDao().insert(
                RoutingLogEntity(level = level, mode = mode, tag = tag, message = message)
            )
        }
    }

    companion object {
        fun defaultImoProfile(): StudioProfileEntity = StudioProfileEntity(
            id = 1,
            name = "IMO Optimized Mode",
            description = "Speech-first EQ, noise gate, gentle compression, and soft peak limiter tuned for IMO calls.",
            imoOptimized = true,
            masterGain = 1.05f,
            gateEnabled = true,
            gateThresholdDb = -40f,
            eqEnabled = true,
            eq60Db = -2.0f,
            eq230Db = -1.0f,
            eq910Db = 1.5f,
            eq3600Db = 3.5f,
            eq12000Db = 1.5f,
            compressorEnabled = true,
            compressorThresholdDb = -18f,
            compressorRatio = 3.5f
        )
    }
}
