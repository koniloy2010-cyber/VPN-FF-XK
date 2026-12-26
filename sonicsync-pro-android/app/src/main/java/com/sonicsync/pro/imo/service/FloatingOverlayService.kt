package com.sonicsync.pro.imo.service

import android.app.Service
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.IBinder
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.SeekBar
import android.widget.TextView
import com.sonicsync.pro.imo.SonicSyncApplication

class FloatingOverlayService : Service() {
    private lateinit var windowManager: WindowManager
    private lateinit var params: WindowManager.LayoutParams
    private var rootView: LinearLayout? = null
    private var bodyView: LinearLayout? = null
    private var minimized = false

    override fun onCreate() {
        super.onCreate()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M && !Settings.canDrawOverlays(this)) {
            (application as SonicSyncApplication).logEvent("WARN", "Overlay", "Overlay permission missing; stopping FloatingOverlayService.")
            stopSelf()
            return
        }
        windowManager = getSystemService(WINDOW_SERVICE) as WindowManager
        buildOverlay()
    }

    private fun buildOverlay() {
        val type = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.WRAP_CONTENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            type,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.START
            x = 32
            y = 220
        }

        val app = application as SonicSyncApplication
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(24, 18, 24, 18)
            background = GradientDrawable().apply {
                setColor(Color.parseColor("#E6111318"))
                cornerRadius = 24f
                setStroke(2, Color.parseColor("#2A3140"))
            }
        }

        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }

        val title = TextView(this).apply {
            text = "SonicSync · ${app.activeModeShort}"
            setTextColor(Color.parseColor("#F1F5F9"))
            textSize = 12f
        }
        val toggleSizeBtn = Button(this).apply {
            text = "−"
            setTextColor(Color.parseColor("#94A3B8"))
            setBackgroundColor(Color.TRANSPARENT)
            setOnClickListener {
                minimized = !minimized
                bodyView?.visibility = if (minimized) View.GONE else View.VISIBLE
                text = if (minimized) "+" else "−"
            }
        }
        val closeBtn = Button(this).apply {
            text = "×"
            setTextColor(Color.parseColor("#EF4444"))
            setBackgroundColor(Color.TRANSPARENT)
            setOnClickListener { stopSelf() }
        }
        header.addView(title, LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f))
        header.addView(toggleSizeBtn)
        header.addView(closeBtn)
        root.addView(header)

        val body = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        val volLabel = TextView(this).apply {
            text = "Master Volume"
            setTextColor(Color.parseColor("#94A3B8"))
            textSize = 11f
        }
        val volSeek = SeekBar(this).apply {
            max = 150
            progress = 100
            setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
                override fun onProgressChanged(sb: SeekBar?, value: Int, fromUser: Boolean) {
                    if (fromUser) app.updateMasterGain(value / 100f)
                }
                override fun onStartTrackingTouch(sb: SeekBar?) {}
                override fun onStopTrackingTouch(sb: SeekBar?) {}
            })
        }

        val row = LinearLayout(this).apply { orientation = LinearLayout.HORIZONTAL }
        val startBtn = Button(this).apply {
            text = "Play / Start"
            setOnClickListener { app.startAudioEngine() }
        }
        val stopBtn = Button(this).apply {
            text = "Stop"
            setOnClickListener { app.stopAudioEngine() }
        }
        val imoBtn = Button(this).apply {
            text = "IMO Mode"
            setOnClickListener { app.applyImoOptimized() }
        }
        row.addView(startBtn)
        row.addView(stopBtn)
        row.addView(imoBtn)

        body.addView(volLabel)
        body.addView(volSeek)
        body.addView(row)
        root.addView(body)
        bodyView = body

        var startX = 0
        var startY = 0
        var touchX = 0f
        var touchY = 0f
        header.setOnTouchListener { view, event ->
            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    startX = params.x; startY = params.y
                    touchX = event.rawX; touchY = event.rawY
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    params.x = startX + (event.rawX - touchX).toInt()
                    params.y = startY + (event.rawY - touchY).toInt()
                    windowManager.updateViewLayout(root, params)
                    true
                }
                MotionEvent.ACTION_UP -> {
                    view.performClick()
                    true
                }
                else -> false
            }
        }

        rootView = root
        try {
            windowManager.addView(root, params)
        } catch (e: Exception) {
            app.logEvent("ERROR", "Overlay", "Failed to attach overlay window: ${e.message}")
            rootView = null
            stopSelf()
        }
    }

    override fun onDestroy() {
        rootView?.let {
            try {
                windowManager.removeView(it)
            } catch (_: IllegalArgumentException) {
                // already detached
            }
        }
        rootView = null
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null
}
