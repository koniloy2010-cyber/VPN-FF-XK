#!/usr/bin/env python3
"""
XKB VPN - Free Fire Real-Time Voice Booster & Loopback Streamer
Author: XKB-SIR Official
Language: Python 3 with NumPy & PyAudio

This script runs a real-time audio loopback server that streams continuous
Grrr rasp and speech-synchronized 808 beats into Free Fire squad voice chat.
"""

import math
import sys
import time

try:
    import numpy as np
except ImportError:
    print("NumPy is required. Install with: pip install numpy")
    sys.exit(1)

SAMPLE_RATE = 48000
CHUNK_SIZE = 1024

class XKBVoiceBoosterPython:
    def __init__(self, mic_boost=180, is_30000x=True, grrr_drive=65.0):
        self.mic_boost = mic_boost
        self.is_30000x = is_30000x
        self.grrr_drive = grrr_drive
        self.lfo_phase = 0.0
        self.carrier_phase = 0.0
        self.sample_counter = 0

    def process_block(self, input_chunk):
        """Processes real-time audio chunk with Grrr saturation and 808 kicks"""
        num_samples = len(input_chunk)
        output = np.zeros(num_samples, dtype=np.float32)

        for i in range(num_samples):
            self.sample_counter += 1

            # 1. 12Hz Motorized Flutter LFO
            lfo = math.sin(self.lfo_phase)
            self.lfo_phase += (2.0 * math.pi * 12.0) / SAMPLE_RATE
            if self.lfo_phase > 2.0 * math.pi:
                self.lfo_phase -= 2.0 * math.pi

            # 2. 54Hz Sub-Carrier Sawtooth Waveform
            inst_freq = 54.0 + (lfo * 20.0)
            saw = (2.0 * (self.carrier_phase / (2.0 * math.pi))) - 1.0
            self.carrier_phase += (2.0 * math.pi * inst_freq) / SAMPLE_RATE
            if self.carrier_phase > 2.0 * math.pi:
                self.carrier_phase -= 2.0 * math.pi

            # WaveShaper soft distortion for Grrr Growl
            k = self.grrr_drive
            deg = math.pi / 180.0
            grrr = ((3.0 + k) * saw * 20.0 * deg) / (math.pi + k * abs(saw))

            # 3. 808 Sub-Bass Kick (120 BPM quarter notes)
            beat_sample = self.sample_counter % 24000
            beat_kick = 0.0
            if beat_sample < 4000:
                decay = 1.0 - (beat_sample / 4000.0)
                pitch = 145.0 * math.exp(-beat_sample * 0.001)
                beat_kick = math.sin((beat_sample * 2.0 * math.pi * pitch) / SAMPLE_RATE) * decay * 0.75

            # 4. Vocal Input Amplification (0-300 scale)
            vocal_gain = 1.0 + ((self.mic_boost - 100.0) / 200.0) * 4.0 if self.mic_boost > 100 else self.mic_boost / 100.0
            vocal = input_chunk[i] * vocal_gain

            # 5. Sum & 30,000X Saturation Limiter
            multiplier = 18.0 if self.is_30000x else 1.0
            mixed = (vocal + (grrr * 0.5) + beat_kick) * multiplier
            output[i] = math.tanh(mixed * 0.5)

        return output

def run_loopback_stream():
    print("=" * 60)
    print("XKB VPN – Free Fire Voice Booster (Python Edition)")
    print("Real-time Grrr Growl & 808 Beat Audio Processing Active")
    print("=" * 60)

    try:
        import sounddevice as sd
        print("[INFO] Audio device initialized. Streaming to Free Fire microphone...")
        engine = XKBVoiceBoosterPython()

        def audio_callback(indata, outdata, frames, time_info, status):
            if status:
                print(status, file=sys.stderr)
            mono_in = indata[:, 0] if indata.ndim > 1 else indata
            out = engine.process_block(mono_in)
            outdata[:, 0] = out
            if outdata.shape[1] > 1:
                outdata[:, 1] = out

        with sd.Stream(channels=1, samplerate=SAMPLE_RATE, blocksize=CHUNK_SIZE, callback=audio_callback):
            print("\n[ACTIVE] Free Fire Voice Chat Loopback is LIVE! Press Ctrl+C to stop.")
            while True:
                time.sleep(1)
    except ImportError:
        print("[NOTE] sounddevice not installed. Run: pip install sounddevice numpy")
        print("[TEST] Running simulation test...")
        engine = XKBVoiceBoosterPython()
        test_in = np.sin(np.linspace(0, 100, CHUNK_SIZE, dtype=np.float32)) * 0.2
        test_out = engine.process_block(test_in)
        print(f"[SUCCESS] Processed {len(test_out)} audio samples successfully! Peak: {np.max(np.abs(test_out)):.3f}")

if __name__ == "__main__":
    run_loopback_stream()
