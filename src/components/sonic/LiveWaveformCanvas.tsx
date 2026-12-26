import React, { useEffect, useRef } from 'react';
import { sonicSyncEngine } from '../../audio/sonicSyncEngine.ts';
import { EngineTelemetry } from '../../audio/sonicSyncTypes.ts';

interface LiveWaveformCanvasProps {
  active: boolean;
  onTelemetry: (t: EngineTelemetry) => void;
}

export const LiveWaveformCanvas: React.FC<LiveWaveformCanvasProps> = ({ active, onTelemetry }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastReportRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    const draw = (now: number) => {
      const width = canvas.width;
      const height = canvas.height;
      ctx.fillStyle = '#0B0D12';
      ctx.fillRect(0, 0, width, height);

      // Subtle center grid lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.lineWidth = 1;
      for (const yRatio of [0.25, 0.5, 0.75]) {
        ctx.beginPath();
        ctx.moveTo(0, height * yRatio);
        ctx.lineTo(width, height * yRatio);
        ctx.stroke();
      }

      const { telemetry, waveform } = sonicSyncEngine.sampleTelemetry();
      if (now - lastReportRef.current > 100) {
        onTelemetry(telemetry);
        lastReportRef.current = now;
      }

      ctx.strokeStyle = telemetry.clipping ? '#EF4444' : active ? '#3B82F6' : '#334155';
      ctx.lineWidth = active ? 2 : 1.5;
      ctx.beginPath();

      const slice = width / waveform.length;
      let x = 0;
      for (let i = 0; i < waveform.length; i++) {
        const sample = active ? waveform[i] : 0;
        const y = height * 0.5 - sample * (height * 0.42);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
        x += slice;
      }
      ctx.stroke();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [active, onTelemetry]);

  return (
    <canvas
      ref={canvasRef}
      width={720}
      height={132}
      className="w-full h-[132px] rounded-lg bg-[#0B0D12]"
      aria-label="Live audio waveform monitor"
    />
  );
};
