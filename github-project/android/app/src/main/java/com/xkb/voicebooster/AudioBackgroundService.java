package com.xkb.voicebooster;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.AudioTrack;
import android.media.MediaRecorder;
import android.os.Build;
import android.os.IBinder;
import android.os.PowerManager;
import android.util.Log;

/**
 * XKB VPN Audio Background Service
 * Keeps real-time audio booster, Grrr growl, and beat synchronization active
 * while Free Fire or any other full-screen mobile game is in progress.
 */
public class AudioBackgroundService extends Service {
    private static final String TAG = "XKB_AudioService";
    private static final String CHANNEL_ID = "XKB_VOICE_BOOSTER_CHANNEL";
    private static final int NOTIFICATION_ID = 8881;

    private PowerManager.WakeLock wakeLock;
    private boolean isProcessing = false;
    private Thread audioThread;

    private static final int SAMPLE_RATE = 48000;
    private static final int CHANNEL_CONFIG_IN = AudioFormat.CHANNEL_IN_MONO;
    private static final int CHANNEL_CONFIG_OUT = AudioFormat.CHANNEL_OUT_MONO;
    private static final int AUDIO_FORMAT = AudioFormat.ENCODING_PCM_16BIT;

    @Override
    public void onCreate() {
        super.onCreate();
        createNotificationChannel();
        acquireWakeLock();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        startForeground(NOTIFICATION_ID, buildForegroundNotification());
        startAudioProcessing();
        return START_STICKY;
    }

    private void acquireWakeLock() {
        PowerManager pm = (PowerManager) getSystemService(Context.POWER_SERVICE);
        if (pm != null) {
            wakeLock = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "XKB:FreeFireVoiceBoosterWakeLock");
            wakeLock.acquire(12 * 60 * 60 * 1000L /* 12 hours */);
        }
    }

    private void startAudioProcessing() {
        if (isProcessing) return;
        isProcessing = true;

        audioThread = new Thread(() -> {
            int bufferSize = AudioRecord.getMinBufferSize(SAMPLE_RATE, CHANNEL_CONFIG_IN, AUDIO_FORMAT);
            if (bufferSize < 2048) bufferSize = 2048;

            AudioRecord record = null;
            AudioTrack track = null;

            try {
                record = new AudioRecord(
                    MediaRecorder.AudioSource.MIC,
                    SAMPLE_RATE,
                    CHANNEL_CONFIG_IN,
                    AUDIO_FORMAT,
                    bufferSize * 2
                );

                track = new AudioTrack.Builder()
                    .setAudioFormat(new AudioFormat.Builder()
                        .setEncoding(AUDIO_FORMAT)
                        .setSampleRate(SAMPLE_RATE)
                        .setChannelMask(CHANNEL_CONFIG_OUT)
                        .build())
                    .setBufferSizeInBytes(bufferSize * 2)
                    .build();

                short[] buffer = new short[bufferSize / 2];
                record.startRecording();
                track.play();

                Log.d(TAG, "Audio Processing Pipeline Active for Free Fire.");

                // Phase accumulators for Grrr & Beats
                double grrrPhase = 0.0;
                double grrrFreq = 54.0;
                double lfoPhase = 0.0;
                long sampleCounter = 0;

                while (isProcessing) {
                    int read = record.read(buffer, 0, buffer.length);
                    if (read > 0) {
                        for (int i = 0; i < read; i++) {
                            sampleCounter++;
                            // Motorized Grrr Rasp Synthesizer (54Hz carrier + 12Hz LFO)
                            double lfo = Math.sin(lfoPhase);
                            lfoPhase += (2.0 * Math.PI * 12.0) / SAMPLE_RATE;
                            if (lfoPhase > 2.0 * Math.PI) lfoPhase -= 2.0 * Math.PI;

                            double instFreq = grrrFreq + (lfo * 20.0);
                            double grrr = Math.sin(grrrPhase) * 0.7;
                            grrrPhase += (2.0 * Math.PI * instFreq) / SAMPLE_RATE;
                            if (grrrPhase > 2.0 * Math.PI) grrrPhase -= 2.0 * Math.PI;

                            // WaveShaper soft distortion
                            grrr = Math.tanh(grrr * 2.8);

                            // 808 Beat Pulse (Quarter-note beat trigger every 24,000 samples @ 120BPM)
                            double beatPulse = 0.0;
                            long beatSample = sampleCounter % 24000;
                            if (beatSample < 3000) {
                                double decay = 1.0 - ((double) beatSample / 3000.0);
                                double kickPitch = 140.0 * Math.exp(-beatSample * 0.001);
                                beatPulse = Math.sin((beatSample * 2.0 * Math.PI * kickPitch) / SAMPLE_RATE) * decay * 0.8;
                            }

                            // Vocal Mix with 300-scale boost
                            double vocal = buffer[i] / 32768.0;
                            double vocalBoost = vocal * 2.8;

                            // Combined signal with soft-limiting
                            double mix = vocalBoost + (grrr * 0.45) + (beatPulse * 0.6);
                            if (mix > 1.0) mix = 1.0;
                            else if (mix < -1.0) mix = -1.0;

                            buffer[i] = (short) (mix * 32767.0);
                        }
                        track.write(buffer, 0, read);
                    }
                }
            } catch (Exception e) {
                Log.e(TAG, "DSP Loop error: ", e);
            } finally {
                if (record != null) {
                    record.stop();
                    record.release();
                }
                if (track != null) {
                    track.stop();
                    track.release();
                }
            }
        });
        audioThread.start();
    }

    private Notification buildForegroundNotification() {
        Intent notificationIntent = new Intent(this, MainActivity.class);
        PendingIntent pendingIntent = PendingIntent.getActivity(
            this, 0, notificationIntent,
            Build.VERSION.SDK_INT >= Build.VERSION_CODES.M ? PendingIntent.FLAG_IMMUTABLE : 0
        );

        Notification.Builder builder;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            builder = new Notification.Builder(this, CHANNEL_ID);
        } else {
            builder = new Notification.Builder(this);
        }

        return builder
            .setContentTitle("XKB VPN – Free Fire Voice Booster")
            .setContentText("Grrr Rasp & 808 Beat Active in Background")
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentIntent(pendingIntent)
            .setOngoing(true)
            .build();
    }

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "XKB VPN Audio Processing",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Background audio booster for Free Fire gameplay");
            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    @Override
    public void onDestroy() {
        isProcessing = false;
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
        }
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
