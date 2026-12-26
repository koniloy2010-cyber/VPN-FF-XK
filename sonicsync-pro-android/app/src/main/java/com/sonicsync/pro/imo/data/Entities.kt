package com.sonicsync.pro.imo.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "audio_sources")
data class AudioSourceEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val type: String, // "MIC", "FILE", "SOUNDBOARD", "CAPTURE"
    val uriOrKey: String,
    val category: String = "General",
    val volume: Float = 1.0f,
    val muted: Boolean = false,
    val loop: Boolean = false,
    val sortOrder: Int = 0
)

@Entity(tableName = "profiles")
data class StudioProfileEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val name: String,
    val description: String,
    val imoOptimized: Boolean = false,
    val masterGain: Float = 1.0f,
    val gateEnabled: Boolean = true,
    val gateThresholdDb: Float = -42.0f,
    val eqEnabled: Boolean = true,
    val eq60Db: Float = 0.0f,
    val eq230Db: Float = 0.0f,
    val eq910Db: Float = 0.0f,
    val eq3600Db: Float = 2.5f,
    val eq12000Db: Float = 1.5f,
    val compressorEnabled: Boolean = true,
    val compressorThresholdDb: Float = -18.0f,
    val compressorRatio: Float = 3.5f,
    val echoEnabled: Boolean = false,
    val echoDelayMs: Float = 220.0f,
    val echoFeedback: Float = 0.28f,
    val echoMix: Float = 0.20f,
    val reverbEnabled: Boolean = false,
    val reverbMix: Float = 0.18f,
    val robotEnabled: Boolean = false,
    val robotFreqHz: Float = 95.0f,
    val pitchEnabled: Boolean = false,
    val pitchSemitones: Float = 0.0f,
    val updatedAtEpochMs: Long = System.currentTimeMillis()
)

@Entity(tableName = "routing_logs")
data class RoutingLogEntity(
    @PrimaryKey(autoGenerate = true) val id: Long = 0,
    val timestampMs: Long = System.currentTimeMillis(),
    val level: String, // "INFO", "WARN", "ERROR"
    val mode: String,  // "NON_ROOT", "ROOT", "SYSTEM"
    val tag: String,
    val message: String
)
