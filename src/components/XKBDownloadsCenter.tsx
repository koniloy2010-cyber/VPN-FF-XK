import React, { useState } from 'react';
import {
  Download,
  Github,
  Chrome,
  Flame,
  CheckCircle,
  ExternalLink,
  Layers,
  Terminal,
  Cpu,
  Radio,
  FileCode2,
  Copy,
  Check,
  Smartphone,
  Headphones,
  Zap
} from 'lucide-react';
import { audioEngine } from '../audio/audioEngine.ts';

interface XKBDownloadsCenterProps {
  onActivateFreeFirePreset?: () => void;
}

export const XKBDownloadsCenter: React.FC<XKBDownloadsCenterProps> = ({
  onActivateFreeFirePreset,
}) => {
  const [copiedLink, setCopiedLink] = useState<string | null>(null);

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedLink(id);
    setTimeout(() => setCopiedLink(null), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-cyan-950/60 via-slate-900 to-blue-950/60 border border-cyan-500/30 p-5 shadow-[0_0_30px_rgba(6,182,212,0.15)]">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black uppercase bg-cyan-400 text-slate-950">
                OFFICIAL DOWNLOAD CENTER
              </span>
              <span className="text-xs text-cyan-400 font-mono">v1.0.0 Pro</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-wide">
              XKB VPN Extension & GitHub Source Package
            </h2>
            <p className="text-xs text-slate-300 max-w-xl">
              Download the ready-to-run <strong>Kiwi Browser Extension</strong> or the complete <strong>GitHub Source Project</strong> with C++ DSP, Java Foreground Service, and automated GitHub Actions APK builder.
            </p>
          </div>

          {onActivateFreeFirePreset && (
            <button
              onClick={onActivateFreeFirePreset}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-slate-950 font-black text-xs hover:brightness-110 transition shadow-[0_0_20px_rgba(249,115,22,0.4)] whitespace-nowrap"
            >
              <Flame className="w-4 h-4 fill-current text-slate-950" />
              <span>ACTIVATE FREE FIRE PRESET</span>
            </button>
          )}
        </div>
      </div>

      {/* HERO CARD: OFFICIAL ANDROID APK (DIRECT 1-TAP INSTALL) */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#0a192f] via-slate-900 to-black border-2 border-cyan-400 p-6 shadow-[0_0_35px_rgba(6,182,212,0.3)] space-y-5">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-black border-2 border-cyan-400 overflow-hidden shadow-[0_0_20px_rgba(6,182,212,0.5)] shrink-0 flex items-center justify-center">
              <img src="/xkb-logo.png" alt="XKB VPN APK Logo" className="w-full h-full object-cover" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-green-500/20 text-green-300 border border-green-500/40">
                  READY TO INSTALL • APK
                </span>
                <span className="text-xs font-mono text-cyan-400">Android 8.0 - 14+</span>
              </div>
              <h3 className="text-xl font-black text-white tracking-wide mt-1">
                XKB VPN Official Android APK (v1.0.0 Pro)
              </h3>
              <p className="text-xs text-slate-300">
                Install directly on your Android phone right now. Pre-compiled, signed, and packaged with real background audio foreground service for Free Fire.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
            <a
              href="/downloads/XKB-VPN-Voice-Booster.apk"
              download="XKB-VPN-Voice-Booster.apk"
              className="w-full sm:w-auto flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-blue-500 hover:brightness-110 text-slate-950 font-black text-sm transition-all shadow-[0_0_25px_rgba(6,182,212,0.6)] animate-pulse"
            >
              <Download className="w-5 h-5 fill-current" />
              <span>DOWNLOAD APK NOW (17 MB)</span>
            </a>
            <button
              onClick={() => handleCopy(window.location.origin + '/downloads/XKB-VPN-Voice-Booster.apk', 'apk')}
              className="p-3.5 rounded-xl bg-slate-950 border border-cyan-500/40 text-slate-300 hover:text-cyan-400 transition"
              title="Copy direct APK download link"
            >
              {copiedLink === 'apk' ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Quick installation steps */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-cyan-900/40 text-xs">
          <div className="flex items-start gap-2 text-slate-300">
            <span className="w-5 h-5 rounded-full bg-cyan-950 border border-cyan-500/50 flex items-center justify-center text-cyan-400 font-bold shrink-0 text-[11px]">1</span>
            <span>Tap <strong>Download APK Now</strong> to save <code className="text-cyan-300">XKB-VPN-Voice-Booster.apk</code>.</span>
          </div>
          <div className="flex items-start gap-2 text-slate-300">
            <span className="w-5 h-5 rounded-full bg-cyan-950 border border-cyan-500/50 flex items-center justify-center text-cyan-400 font-bold shrink-0 text-[11px]">2</span>
            <span>Open the notification or Downloads folder and tap <strong>Install</strong>.</span>
          </div>
          <div className="flex items-start gap-2 text-slate-300">
            <span className="w-5 h-5 rounded-full bg-cyan-950 border border-cyan-500/50 flex items-center justify-center text-cyan-400 font-bold shrink-0 text-[11px]">3</span>
            <span>Open XKB VPN, grant Microphone access, and dominate Free Fire voice chat!</span>
          </div>
        </div>
      </div>

      {/* Alternative Options: Kiwi Extension & GitHub Source */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* CARD 1: Kiwi Browser Extension */}
        <div className="flex flex-col justify-between bg-slate-900/90 border border-cyan-500/30 hover:border-cyan-400/60 rounded-2xl p-5 shadow-lg transition-all space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-cyan-950/80 border border-cyan-400/50 flex items-center justify-center text-cyan-400">
                  <Chrome className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    Kiwi Browser Extension
                  </h3>
                  <p className="text-xs font-mono text-cyan-400">
                    xkb-voice-booster-kiwi-extension.zip • ~57 KB
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-950 text-cyan-300 border border-cyan-800">
                MV3 Offline
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Designed specifically for Android Kiwi Browser. Runs inside background offscreen audio workers, retaining continuous microphone amplification and Grrr/Beat sound generation without mobile tab suspension.
            </p>

            {/* Features list */}
            <div className="bg-black/40 rounded-xl p-3 border border-slate-800/80 space-y-1.5 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>54Hz Sub-bass Grrr oscillator + 12Hz LFO</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>808 Beat pulser with synchronized step sequencing</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>Background offscreen audio document (keeps mic awake)</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span>Official electric-blue UI & XKB-SIR branding</span>
              </div>
            </div>

            {/* How to install */}
            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-slate-200">How to install in Kiwi Browser on Android:</div>
              <ol className="list-decimal list-inside text-slate-400 space-y-1 text-[11px]">
                <li>Tap <strong>Download Extension (.zip)</strong> below.</li>
                <li>Unzip the file using your phone&apos;s Files app or ZArchiver.</li>
                <li>Open <strong>Kiwi Browser</strong> and navigate to <code className="text-cyan-300 bg-slate-950 px-1 py-0.5 rounded">chrome://extensions</code>.</li>
                <li>Turn ON <strong>Developer mode</strong> (top-right toggle).</li>
                <li>Tap <strong>+ (from .zip / .crx / dir)</strong> and select the unzipped folder.</li>
                <li>Open extension from the Kiwi Browser menu &amp; tap <strong>START BOOSTER</strong>!</li>
              </ol>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-2">
            <a
              href="/downloads/xkb-voice-booster-kiwi-extension.zip"
              download="xkb-voice-booster-kiwi-extension.zip"
              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs transition shadow-[0_0_15px_rgba(6,182,212,0.4)]"
            >
              <Download className="w-4 h-4" />
              <span>DOWNLOAD EXTENSION (.ZIP)</span>
            </a>
            <button
              onClick={() => handleCopy(window.location.origin + '/downloads/xkb-voice-booster-kiwi-extension.zip', 'kiwi')}
              className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-cyan-400 transition"
              title="Copy direct download link"
            >
              {copiedLink === 'kiwi' ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* CARD 2: GitHub Repository & APK Builder */}
        <div className="flex flex-col justify-between bg-slate-900/90 border border-blue-500/30 hover:border-blue-400/60 rounded-2xl p-5 shadow-lg transition-all space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-blue-950/80 border border-blue-400/50 flex items-center justify-center text-blue-400">
                  <Github className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    GitHub Project &amp; APK Source
                  </h3>
                  <p className="text-xs font-mono text-blue-400">
                    xkb-vpn-github-source.zip • ~13.7 MB
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-950 text-blue-300 border border-blue-800">
                Full-Stack
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Complete source repository combining <strong>C++ DSP</strong>, <strong>Java Android Foreground Service</strong>, <strong>Python Streamer</strong>, and <strong>GitHub Actions CI/CD</strong> to build the Android APK in the cloud.
            </p>

            {/* Architecture Stack */}
            <div className="bg-black/40 rounded-xl p-3 border border-slate-800/80 space-y-1.5 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span><strong>C++ Core:</strong> WaveShaper, Biquad shelves, tanh soft limiter</span>
              </div>
              <div className="flex items-center gap-2">
                <Radio className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span><strong>Java Service:</strong> AudioRecord/AudioTrack + PARTIAL_WAKE_LOCK</span>
              </div>
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span><strong>Python Streamer:</strong> PyAudio real-time loopback for PC emulators</span>
              </div>
              <div className="flex items-center gap-2">
                <FileCode2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span><strong>CI/CD Workflow:</strong> Automatic APK compilation via GitHub Actions</span>
              </div>
            </div>

            {/* How to build APK on GitHub */}
            <div className="space-y-1.5 text-xs">
              <div className="font-bold text-slate-200">How to build your APK with GitHub:</div>
              <ol className="list-decimal list-inside text-slate-400 space-y-1 text-[11px]">
                <li>Tap <strong>Download GitHub Source (.zip)</strong> below.</li>
                <li>Unzip and upload/push files to a new repository on your GitHub account.</li>
                <li>Click the <strong>Actions</strong> tab on your GitHub repository.</li>
                <li>Watch the automated build finish (~2 mins) and download the <strong>APK artifact</strong>!</li>
                <li>Transfer the <code className="text-blue-300 bg-slate-950 px-1 py-0.5 rounded">app-debug.apk</code> to your phone and install!</li>
              </ol>
            </div>
          </div>

          <div className="pt-2 flex items-center gap-2">
            <a
              href="/downloads/xkb-vpn-github-source.zip"
              download="xkb-vpn-github-source.zip"
              className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-black text-xs transition shadow-[0_0_15px_rgba(37,99,235,0.4)]"
            >
              <Download className="w-4 h-4" />
              <span>DOWNLOAD GITHUB SOURCE (.ZIP)</span>
            </a>
            <button
              onClick={() => handleCopy(window.location.origin + '/downloads/xkb-vpn-github-source.zip', 'github')}
              className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 hover:text-blue-400 transition"
              title="Copy direct download link"
            >
              {copiedLink === 'github' ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 3: FREE FIRE GAMING SQUAD MODE GUIDE */}
      <div className="bg-slate-950 border border-orange-500/40 rounded-2xl p-5 shadow-[0_0_25px_rgba(249,115,22,0.1)] space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-950/80 border border-orange-500/60 flex items-center justify-center text-orange-400">
            <Flame className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <span>Free Fire Background Squad Voice &amp; Grrr Sound Guide</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-500/20 text-orange-300 border border-orange-500/40">
                SQUAD DOMINATION
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Guaranteeing that your teammates hear your amplified voice, 54Hz Grrr growl, and 808 beat pulses when Free Fire is open.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center gap-2 font-bold text-orange-400">
              <Smartphone className="w-4 h-4" />
              <span>1. Android Background Lock</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Android aggressively pauses background apps unless a Foreground Service or Media Carrier is active. The XKB VPN APK runs <code className="text-cyan-300 font-mono">AudioBackgroundService</code> with <code className="text-cyan-300 font-mono">PARTIAL_WAKE_LOCK</code> so audio runs continuously.
            </p>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center gap-2 font-bold text-orange-400">
              <Headphones className="w-4 h-4" />
              <span>2. Audio Routing to Squad</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              When using speakerphone or virtual loopback, XKB VPN continuously outputs the high-power Grrr synthesizer and beat sequencer into your microphone pickup, broadcasting directly into the Free Fire squad audio stream.
            </p>
          </div>

          <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center gap-2 font-bold text-orange-400">
              <Zap className="w-4 h-4" />
              <span>3. Anti-Clipping Limiter</span>
            </div>
            <p className="text-slate-300 text-[11px] leading-relaxed">
              Even at 30,000X boost, our built-in hyperbolic tangent limiter dynamically shapes wave peaks to ensure clean, massive presence without static distortion or hardware strain.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
