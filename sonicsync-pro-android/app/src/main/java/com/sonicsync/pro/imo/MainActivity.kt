package com.sonicsync.pro.imo

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.content.ContextCompat
import com.sonicsync.pro.imo.service.FloatingOverlayService
import com.sonicsync.pro.imo.service.SonicSyncForegroundService
import com.sonicsync.pro.imo.ui.SonicSyncApp
import com.sonicsync.pro.imo.ui.theme.SonicSyncTheme

class MainActivity : ComponentActivity() {
    private val permissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestMultiplePermissions()
    ) { results ->
        val app = application as SonicSyncApplication
        results.forEach { (perm, granted) ->
            app.logEvent(if (granted) "INFO" else "WARN", "Permission", "$perm -> $granted")
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        requestAudioPermissions()
        val app = application as SonicSyncApplication
        setContent {
            SonicSyncTheme {
                SonicSyncApp(
                    app = app,
                    onStartService = {
                        val intent = Intent(this, SonicSyncForegroundService::class.java)
                            .setAction(SonicSyncForegroundService.ACTION_START)
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                            startForegroundService(intent)
                        } else {
                            startService(intent)
                        }
                    },
                    onStopService = {
                        startService(
                            Intent(this, SonicSyncForegroundService::class.java)
                                .setAction(SonicSyncForegroundService.ACTION_STOP)
                        )
                    },
                    onLaunchOverlay = {
                        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) {
                            startActivity(
                                Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:$packageName"))
                            )
                        } else {
                            startService(Intent(this, FloatingOverlayService::class.java))
                        }
                    }
                )
            }
        }
    }

    private fun requestAudioPermissions() {
        val required = mutableListOf(Manifest.permission.RECORD_AUDIO)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            required += Manifest.permission.POST_NOTIFICATIONS
            required += Manifest.permission.READ_MEDIA_AUDIO
        } else {
            required += Manifest.permission.READ_EXTERNAL_STORAGE
        }
        val missing = required.filter {
            ContextCompat.checkSelfPermission(this, it) != PackageManager.PERMISSION_GRANTED
        }
        if (missing.isNotEmpty()) {
            permissionLauncher.launch(missing.toTypedArray())
        }
    }
}
