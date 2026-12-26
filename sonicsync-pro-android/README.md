# SonicSync Pro – IMO Ultimate Edition

Native Android (Kotlin + Jetpack Compose + Room + C++20 Oboe/AAudio) dual-mode virtual audio console engineered around maximum reliability and honest platform compatibility for IMO Messenger voice and video calls.

## Dual Compatibility Architecture

- **Android 15+ (API 35+) Non-Root Mode** (`NonRootAudioEngine.kt`):
  Uses Oboe/AAudio low-latency full-duplex streaming (`VoiceCommunication`), `MediaProjection` + `AudioPlaybackCapture` (`MediaProjectionCaptureService.kt`), `AudioFocusRequest`, `AudioManager.setCommunicationDevice()`, persistent Foreground Service (`microphone|mediaPlayback`), and a draggable `SYSTEM_ALERT_WINDOW` floating overlay (`FloatingOverlayService.kt`).
  *Platform notice*: Android non-root sandboxing does not allow an ordinary app to replace another app's `AudioRecord` VoIP microphone capture directly. Use a USB-C OTG audio loopback interface, TRRS splitter, or Root Mode when full system-level mic replacement into IMO is required.
- **Root Mode** (`RootAudioEngine.kt`):
  Automatically activated on any Android version when verified `su` access (Magisk / KernelSU / APatch) is detected. Inspects `dumpsys media.audio_flinger`, `dumpsys media.audio_policy`, and existing `/vendor/etc/audio_policy*.xml` configurations safely without modifying `/system` directly.
- **Android 14 and Below (Non-Root)**:
  The app explicitly notifies the user that root access is required for system-level routing into IMO.

## Build Instructions

1. Open `sonicsync-pro-android/` in Android Studio Ladybug (2024.2+) or newer.
2. Ensure Android SDK 35, NDK 26.3+, and CMake 3.22.1 are installed.
3. Run `./gradlew :app:assembleDebug` (or push to GitHub to run `.github/workflows/build-android.yml`).

> Note: This source package was generated without a Gradle/Android SDK toolchain in the authoring container, so no pre-built APK is bundled inside this archive.
