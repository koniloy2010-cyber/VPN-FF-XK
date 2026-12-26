# XKB VPN – Premium Voice Booster (Official Source & APK Builder)

<div align="center">
  <img src="web/public/xkb-logo.png" alt="XKB VPN Logo" width="160" />
  <h3>Ultimate 30,000X Voice Modulation & Background Audio Service for Free Fire & Android</h3>
  <p><strong>Powered by C++ DSP Native Core, Android Java Foreground Service, Python Streamer & React PWA</strong></p>
</div>

---

## ⚡ Key Highlights

- **Extreme Voice Boost**: 0–300 display scale with up to **30,000X** dynamic saturation boost.
- **Grrr ("ঘ্যার ঘ্যার") Engine**: 54Hz sub-bass sawtooth oscillator modulated by a 12Hz aggressive LFO.
- **Beat-Beat ("বিট বিট") 808 Sequencer**: Synced 128 BPM sub-bass kick pulses that cut through in-game squad chat.
- **Free Fire Background Persistence**: Android Foreground Service (`AudioBackgroundService.java`) with `PARTIAL_WAKE_LOCK` and continuous audio routing that keeps your mic loud and active even when Free Fire is full-screen.
- **Hardware Safe Limiter**: Hyperbolic tangent (`tanh`) distortion shaper that prevents clipping, audio tears, or phone speaker damage.

---

## 📱 How to Build the Android APK on GitHub (Zero Setup Required)

This repository includes a pre-configured **GitHub Actions CI/CD Workflow** (`.github/workflows/build-apk.yml`) that compiles the Android APK in the cloud for you:

1. **Create a new GitHub Repository**:
   - Go to [GitHub](https://github.com/new) and create a repository named `xkb-vpn-voice-booster`.
2. **Push this code to your repository**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit of XKB VPN Voice Booster"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/xkb-vpn-voice-booster.git
   git push -u origin main
   ```
3. **Download Your Compiled APK**:
   - Go to the **Actions** tab in your GitHub repository.
   - Click on the **Build XKB VPN Android APK** run.
   - Once completed (takes ~1-2 minutes), scroll down to **Artifacts** and download:
     📦 `XKB-VPN-Voice-Booster-Debug-APK.zip`
   - Unzip and install `app-debug.apk` directly on your Android phone!

---

## 🎮 How to Use with Free Fire (Squad "ঘ্যার ঘ্যার" & "বিট বিট" Mode)

To make sure your teammates and opponents in squad/group hear your boosted voice with the legendary Grrr and Beat sounds:

1. **Launch XKB VPN**:
   - Open the app (or Kiwi Extension).
   - Turn **START ENGINE** to **ACTIVE**.
   - Set **Microphone Boost** to `300` and toggle **30,000X Extreme Power**.
   - Enable **FREE FIRE MODE** (ensures Grrr 54Hz oscillator and 808 Beat are both active).
2. **Select Audio Output**:
   - Set your phone output to **Speaker** (or use a splitter / virtual loopback).
3. **Open Free Fire**:
   - Minimize or leave XKB VPN running (the Foreground Service / Kiwi Offscreen Audio will keep running indefinitely in the background).
   - Enter your Free Fire squad lobby.
   - Turn on your **Free Fire in-game microphone**.
4. **Result**:
   - As you speak, your voice is amplified with the hyper-distortion Grrr growl and heavy 808 beat pulses directly into your squad's headsets!

---

## 🌐 Kiwi Browser Extension Installation (Android)

If you prefer running XKB VPN inside Kiwi Browser on your Android phone:

1. Download `xkb-voice-booster-kiwi-extension.zip`.
2. Unzip it to a folder on your phone (e.g., using ZArchiver or your Files app).
3. Open **Kiwi Browser**.
4. In the address bar, type `chrome://extensions`.
5. Turn ON **Developer mode** (toggle at top right).
6. Tap **+ (from .zip / .crx / dir)** or **Load unpacked**, and select the unzipped extension folder.
7. Tap the three dots (Kiwi menu) -> scroll to the bottom -> tap **XKB VPN Voice Booster**.
8. Click **START BOOSTER** and grant microphone permissions!

---

## 🐍 Python Streamer for PC Emulators (BlueStacks / LDPlayer / Termux)

For users playing Free Fire on PC emulators or running Linux/Termux:

```bash
cd python
pip install numpy pyaudio
python xkb_freefire_streamer.py
```

Controls:
- Real-time 48kHz audio processing
- 54Hz Grrr sub-bass synth
- 808 Beat pulser with automatic soft-limiting

---

## 🛠️ Project Structure

```
├── .github/workflows/
│   └── build-apk.yml               # GitHub Actions CI/CD to build APK
├── android/
│   ├── app/
│   │   ├── src/main/
│   │   │   ├── AndroidManifest.xml # FOREGROUND_SERVICE & RECORD_AUDIO
│   │   │   ├── java/com/xkb/voicebooster/
│   │   │   │   ├── MainActivity.java
│   │   │   │   └── AudioBackgroundService.java
│   │   │   └── assets/www/         # Embedded PWA Web Bundle
│   │   └── build.gradle
│   ├── build.gradle
│   └── settings.gradle
├── cpp/
│   ├── CMakeLists.txt              # CMake build for Android NDK
│   ├── xkb_dsp_core.h              # C++ DSP Core Header
│   └── xkb_dsp_core.cpp            # WaveShaper, Biquad & 808 Synth
├── python/
│   └── xkb_freefire_streamer.py    # NumPy/PyAudio real-time DSP
├── web/                            # Full React + Vite + Tailwind Source
└── README.md
```

---

## ⚖️ License & Disclaimer

Designed strictly for entertainment, gaming voice chat, and audio enhancement. XKB VPN includes a built-in safety hyperbolic limiter to prevent excessive acoustic levels.
