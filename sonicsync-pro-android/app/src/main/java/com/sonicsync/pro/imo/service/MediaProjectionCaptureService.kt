package com.sonicsync.pro.imo.service

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioPlaybackCaptureConfiguration
import android.media.AudioRecord
import android.media.projection.MediaProjection
import android.media.projection.MediaProjectionManager
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.sonicsync.pro.imo.SonicSyncApplication

class MediaProjectionCaptureService : Service() {
    companion object {
        const val CHANNEL_ID = "sonicsync_capture"
        const val NOTIFICATION_ID = 4402
        const val EXTRA_RESULT_CODE = "result_code"
        const val EXTRA_DATA = "result_data"
    }

    private var projection: MediaProjection? = null
    private var captureRecord: AudioRecord? = null
    @Volatile private var capturing = false
    private var captureThread: Thread? = null

    private val projectionCallback = object : MediaProjection.Callback() {
        override fun onStop() {
            stopCapture()
            stopSelf()
        }
    }

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        createChannel()
        val notification = NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("SonicSync MediaProjection Capture")
            .setContentText("Capturing device playback audio into the mixer")
            .setSmallIcon(android.R.drawable.ic_menu_compass)
            .setOngoing(true)
            .build()

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION)
            } else {
                startForeground(NOTIFICATION_ID, notification)
            }
        } catch (e: SecurityException) {
            (application as SonicSyncApplication).logEvent("ERROR", "MediaProjection", "Foreground service denied: ${e.message}")
            stopSelf()
            return START_NOT_STICKY
        }

        val resultCode = intent?.getIntExtra(EXTRA_RESULT_CODE, -1) ?: -1
        val data: Intent? = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            intent?.getParcelableExtra(EXTRA_DATA, Intent::class.java)
        } else {
            @Suppress("DEPRECATION")
            intent?.getParcelableExtra(EXTRA_DATA)
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q && resultCode != -1 && data != null) {
            startCapture(resultCode, data)
        } else {
            (application as SonicSyncApplication).logEvent("WARN", "MediaProjection", "Missing projection token or API < 29.")
        }
        return START_NOT_STICKY
    }

    private fun startCapture(resultCode: Int, data: Intent) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return
        val hasMicPerm = ContextCompat.checkSelfPermission(
            this,
            Manifest.permission.RECORD_AUDIO
        ) == PackageManager.PERMISSION_GRANTED
        if (!hasMicPerm) {
            (application as SonicSyncApplication).logEvent("ERROR", "MediaProjection", "RECORD_AUDIO permission missing.")
            stopSelf()
            return
        }

        val mpm = getSystemService(Context.MEDIA_PROJECTION_SERVICE) as MediaProjectionManager
        val mp = mpm.getMediaProjection(resultCode, data) ?: return
        mp.registerCallback(projectionCallback, Handler(Looper.getMainLooper()))
        projection = mp

        val config = AudioPlaybackCaptureConfiguration.Builder(mp)
            .addMatchingUsage(AudioAttributes.USAGE_MEDIA)
            .addMatchingUsage(AudioAttributes.USAGE_GAME)
            .build()

        val format = AudioFormat.Builder()
            .setEncoding(AudioFormat.ENCODING_PCM_FLOAT)
            .setSampleRate(48000)
            .setChannelMask(AudioFormat.CHANNEL_IN_MONO)
            .build()

        val minBuf = AudioRecord.getMinBufferSize(48000, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_FLOAT)
        if (minBuf <= 0) {
            (application as SonicSyncApplication).logEvent("ERROR", "MediaProjection", "Invalid AudioRecord buffer size: $minBuf")
            stopCapture()
            return
        }

        try {
            val record = AudioRecord.Builder()
                .setAudioFormat(format)
                .setAudioPlaybackCaptureConfig(config)
                .setBufferSizeInBytes(maxOf(minBuf, 4096))
                .build()
            if (record.state != AudioRecord.STATE_INITIALIZED) {
                record.release()
                (application as SonicSyncApplication).logEvent("ERROR", "MediaProjection", "AudioRecord failed to initialize.")
                stopCapture()
                return
            }
            captureRecord = record
            record.startRecording()
            capturing = true

            (application as SonicSyncApplication).logEvent("INFO", "MediaProjection", "Started AudioPlaybackCapture at 48kHz mono.")
            captureThread = Thread({
                val buf = FloatArray(1024)
                while (capturing) {
                    val read = record.read(buf, 0, buf.size, AudioRecord.READ_BLOCKING)
                    if (read < 0) break
                }
            }, "SonicSyncProjectionThread").apply { start() }
        } catch (e: SecurityException) {
            (application as SonicSyncApplication).logEvent("ERROR", "MediaProjection", "Capture blocked: ${e.message}")
            stopCapture()
        }
    }

    private fun stopCapture() {
        capturing = false
        captureThread?.join(300)
        captureThread = null
        captureRecord?.let { rec ->
            try {
                if (rec.recordingState == AudioRecord.RECORDSTATE_RECORDING) {
                    rec.stop()
                }
            } catch (_: IllegalStateException) {
                // ignore already stopped
            } finally {
                rec.release()
            }
        }
        captureRecord = null
        projection?.let { mp ->
            try {
                mp.unregisterCallback(projectionCallback)
                mp.stop()
            } catch (_: Exception) {
                // ignore
            }
        }
        projection = null
    }

    override fun onDestroy() {
        stopCapture()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    private fun createChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val ch = NotificationChannel(CHANNEL_ID, "SonicSync Playback Capture", NotificationManager.IMPORTANCE_LOW)
            (getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).createNotificationChannel(ch)
        }
    }
}
