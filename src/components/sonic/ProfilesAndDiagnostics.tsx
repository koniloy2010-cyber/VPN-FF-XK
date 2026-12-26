import React, { useState } from 'react';
import { Download, Trash2, Copy, CheckCircle2, AlertTriangle, Shield } from 'lucide-react';
import {
  OperatingMode,
  RoutingLogEntry,
  StudioProfile,
} from '../../audio/sonicSyncTypes.ts';

interface ProfilesViewProps {
  profiles: StudioProfile[];
  activeProfileId: string;
  onLoadProfile: (profile: StudioProfile) => void;
  onSaveNewProfile: (name: string, description: string) => void;
  onDeleteProfile: (id: string) => void;
}

export const ProfilesView: React.FC<ProfilesViewProps> = ({
  profiles,
  activeProfileId,
  onLoadProfile,
  onSaveNewProfile,
  onDeleteProfile,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSaveNewProfile(name.trim(), description.trim() || 'Saved custom voice, mixer, and DSP setup.');
    setName('');
    setDescription('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[#F1F5F9]">Saved Studio Profiles</h2>
        <p className="text-sm text-[#94A3B8] mt-1">
          Save and restore complete microphone gains, source levels, EQ curves, and effects chains in one tap.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="rounded-xl bg-[#111318] border border-[#232732] p-5 flex flex-col md:flex-row gap-3">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Profile name (e.g., Night Group Call)"
          className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#0B0D12] border border-[#232732] text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-[#3B82F6]"
        />
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Short note (optional)"
          className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#0B0D12] border border-[#232732] text-sm text-[#F1F5F9] placeholder-[#64748B] focus:outline-none focus:border-[#3B82F6]"
        />
        <button
          type="submit"
          className="px-5 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-medium transition-colors whitespace-nowrap"
        >
          Save Current Setup
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {profiles.map((profile) => {
          const isActive = profile.id === activeProfileId;
          return (
            <div
              key={profile.id}
              className={`rounded-xl bg-[#111318] border p-5 flex flex-col justify-between gap-4 ${
                isActive ? 'border-[#3B82F6]' : 'border-[#232732]'
              }`}
            >
              <div className="space-y-1.5">
                <div className="text-xs text-[#64748B]">
                  {profile.imoOptimized ? 'IMO Optimized' : profile.builtIn ? 'Built-in Preset' : 'Custom Profile'} · {profile.updatedAt}
                </div>
                <h3 className="text-base font-medium text-[#F1F5F9]">{profile.name}</h3>
                <p className="text-xs text-[#94A3B8] leading-relaxed">{profile.description}</p>
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#232732]">
                <button
                  onClick={() => onLoadProfile(profile)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-[#10B981]/20 text-[#34D399]'
                      : 'bg-[#171A21] hover:bg-[#232938] text-[#F1F5F9]'
                  }`}
                >
                  {isActive ? 'Active' : 'Load Profile'}
                </button>
                {!profile.builtIn && (
                  <button
                    onClick={() => onDeleteProfile(profile.id)}
                    className="p-1.5 rounded hover:bg-[#1E232E] text-[#64748B] hover:text-[#EF4444]"
                    aria-label={`Delete ${profile.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface DiagnosticsViewProps {
  mode: OperatingMode;
  onSelectMode: (m: OperatingMode) => void;
  logs: RoutingLogEntry[];
  onClearLogs: () => void;
}

export const DiagnosticsView: React.FC<DiagnosticsViewProps> = ({
  mode,
  onSelectMode,
  logs,
  onClearLogs,
}) => {
  const [filter, setFilter] = useState<'all' | 'info' | 'warn' | 'error'>('all');
  const [copied, setCopied] = useState(false);
  const filtered = filter === 'all' ? logs : logs.filter((l) => l.level === filter);

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(`${window.location.origin}/downloads/SonicSync-Pro-IMO-Ultimate-Android-Source.zip`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-[#F1F5F9]">Compatibility, Routing &amp; Android Source</h2>
        <p className="text-sm text-[#94A3B8] mt-1">
          Inspect dual-mode behavior, honest Android audio routing boundaries, live engine logs, and download the complete Kotlin/Compose/Room/Oboe project.
        </p>
      </div>

      {/* Android Studio Source Archive Download */}
      <section className="rounded-xl bg-[#111318] border border-[#232732] p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <div className="text-xs text-[#94A3B8] font-mono">com.sonicsync.pro.imo · Kotlin · Jetpack Compose · Room · C++20 Oboe/AAudio</div>
          <h3 className="text-lg font-semibold text-[#F1F5F9]">SonicSync Pro – IMO Ultimate Android Project</h3>
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            Includes dual engines (<code className="text-[#CBD5E1]">NonRootAudioEngine.kt</code>, <code className="text-[#CBD5E1]">RootAudioEngine.kt</code>), <code className="text-[#CBD5E1]">RootDetector.kt</code>, <code className="text-[#CBD5E1]">MediaProjectionCaptureService.kt</code>, <code className="text-[#CBD5E1]">FloatingOverlayService.kt</code>, Room database, native C++ DSP chain, and GitHub Actions CI workflow. No APK is pre-compiled in this browser container.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="/downloads/SonicSync-Pro-IMO-Ultimate-Android-Source.zip"
            download="SonicSync-Pro-IMO-Ultimate-Android-Source.zip"
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-white text-sm font-medium transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>Download Source ZIP</span>
          </a>
          <button
            onClick={handleCopyUrl}
            className="p-2.5 rounded-lg bg-[#171A21] hover:bg-[#1F242E] text-[#CBD5E1]"
            aria-label="Copy download link"
          >
            {copied ? <CheckCircle2 className="w-4 h-4 text-[#10B981]" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>
      </section>

      {/* Dual Compatibility Mode Matrix */}
      <section className="rounded-xl bg-[#111318] border border-[#232732] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-medium text-[#F1F5F9]">Dual Compatibility Mode Simulator</h3>
            <p className="text-xs text-[#94A3B8]">
              Preview how the Android app switches between Non-Root (API 35+), Root Mode, and Android ≤14 warnings.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0B0D12]">
            {(
              [
                { id: 'non_root_15', label: 'Android 15+ Non-Root' },
                { id: 'root_mode', label: 'Root Mode' },
                { id: 'root_required_legacy', label: 'Android ≤14' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => onSelectMode(opt.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  mode === opt.id ? 'bg-[#1D222D] text-[#F1F5F9]' : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="rounded-lg bg-[#0B0D12] p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 font-medium text-[#10B981]">
              <Shield className="w-3.5 h-3.5" />
              <span>Android 15+ Non-Root</span>
            </div>
            <p className="text-[#94A3B8] leading-relaxed">
              Runs Oboe/AAudio, MediaProjection capture, AudioFocus, communication device routing, and overlay controls. Direct hijack of IMO&apos;s VoIP mic still requires hardware loopback (USB-C OTG / TRRS) due to Android sandboxing.
            </p>
          </div>
          <div className="rounded-lg bg-[#0B0D12] p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 font-medium text-[#93C5FD]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Root Mode (Any Version)</span>
            </div>
            <p className="text-[#94A3B8] leading-relaxed">
              Verifies su/Magisk/KernelSU/APatch access automatically. Queries AudioFlinger and AudioPolicyService dumps to assist safe virtual submix/policy routing overlays without writing directly to /system.
            </p>
          </div>
          <div className="rounded-lg bg-[#0B0D12] p-4 space-y-1.5">
            <div className="flex items-center gap-1.5 font-medium text-[#F59E0B]">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Android 14 &amp; Below</span>
            </div>
            <p className="text-[#94A3B8] leading-relaxed">
              Full system-level microphone injection requires root access. Without root, the app displays a clear notice while keeping local mixing, effects, and monitoring available.
            </p>
          </div>
        </div>
      </section>

      {/* Routing Log Viewer */}
      <section className="rounded-xl bg-[#111318] border border-[#232732] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#232732]">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-medium text-[#F1F5F9]">Internal Audio Routing Log</h3>
            <span className="text-xs font-mono text-[#64748B]">{filtered.length} events</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#0B0D12]">
              {(['all', 'info', 'warn', 'error'] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setFilter(lvl)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium capitalize ${
                    filter === lvl ? 'bg-[#1D222D] text-[#F1F5F9]' : 'text-[#94A3B8]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
            <button
              onClick={onClearLogs}
              className="px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#171A21] hover:bg-[#1F242E] text-[#94A3B8]"
            >
              Clear
            </button>
          </div>
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-[#1A1E27] font-mono text-xs">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-[#64748B]">No routing events recorded for this filter.</div>
          ) : (
            filtered.map((entry) => (
              <div key={entry.id} className="px-5 py-2.5 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
                <span className="text-[#64748B] shrink-0">{entry.timestamp}</span>
                <span
                  className={`uppercase w-12 shrink-0 ${
                    entry.level === 'error'
                      ? 'text-[#EF4444]'
                      : entry.level === 'warn'
                      ? 'text-[#F59E0B]'
                      : 'text-[#10B981]'
                  }`}
                >
                  {entry.level}
                </span>
                <span className="text-[#93C5FD] w-24 shrink-0">{entry.tag}</span>
                <span className="text-[#CBD5E1] flex-1">{entry.message}</span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
