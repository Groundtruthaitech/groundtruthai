/**
 * DiagnosticsRibbon — 30px bottom ticker strip (design.md §7.3).
 * Left: throughput metrics rotating every 4s. Center: synaptic line with
 * 5 micro-pulses flowing continuously. Right: INTEGRITY: SEALED ◈ gold +
 * latency (click → /integrity). Pure mono 10px, opacity 0.75.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const METRICS = ['SAR 2.1 GB/s', 'FUSION 87%', 'CORE TEMP NOMINAL', 'UPLINK 940 Mb/s', 'INFER 41 TFLOP/s'];

export default function DiagnosticsRibbon() {
  const [idx, setIdx] = useState(0);
  const [latency, setLatency] = useState(23);

  useEffect(() => {
    const id = window.setInterval(() => setIdx((i) => (i + 1) % METRICS.length), 4000);
    const id2 = window.setInterval(() => setLatency(18 + Math.round(Math.random() * 14)), 2600);
    return () => { window.clearInterval(id); window.clearInterval(id2); };
  }, []);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex h-[30px] items-center justify-between border-t border-gt-line bg-gt-abyss/85 px-4 font-mono text-[10px] uppercase tracking-label opacity-95 backdrop-blur-sm">
      {/* rotating throughput metric */}
      <div className="relative w-44 overflow-hidden text-gt-mist">
        <span key={idx} className="inline-block animate-[fadeSlide_450ms_cubic-bezier(0.16,1,0.3,1)]">
          <span className="mr-2 inline-block h-1 w-1 rounded-full bg-gt-teal align-middle" />
          {METRICS[idx]}
        </span>
        <style>{`@keyframes fadeSlide{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}`}</style>
      </div>

      {/* synaptic line with 5 flowing micro-pulses */}
      <div className="relative hidden h-px flex-1 mx-8 bg-gt-dim/40 sm:block">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="absolute top-1/2 h-[3px] w-[3px] -translate-y-1/2 rounded-full bg-gt-teal"
            style={{
              animation: `gtPulseTravel 3.2s linear infinite`,
              animationDelay: `${i * 0.64}s`,
            }}
          />
        ))}
        <style>{`@keyframes gtPulseTravel{from{left:0%;opacity:0}8%{opacity:1}92%{opacity:1}to{left:100%;opacity:0}}`}</style>
      </div>

      {/* integrity + latency */}
      <div className="flex items-center gap-4">
        <span className="text-gt-gold">INTEGRITY: SEALED ◈</span>
        <Link
          to="/integrity"
          className="text-gt-mist transition-colors duration-micro hover:text-gt-cyan"
          data-cursor="interactive"
        >
          {latency}ms
        </Link>
      </div>
    </div>
  );
}
