/**
 * StatusBar — settings.md §5: 56px full-width mono status row, hairline top.
 * Live session uptime (ticks every second), latency, ALL SYSTEMS NOMINAL ◈
 * with a 6s glyph pulse. Fades in last (delay 500ms).
 */
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

const BOOT_OFFSET_S = 1 * 3600 + 47 * 60 + 22; // 01:47:22 at mount

function fmt(totalS: number) {
  const h = Math.floor(totalS / 3600);
  const m = Math.floor((totalS % 3600) / 60);
  const s = totalS % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function StatusBar() {
  const [uptime, setUptime] = useState(BOOT_OFFSET_S);
  const [latency, setLatency] = useState(18);

  useEffect(() => {
    const id = window.setInterval(() => setUptime((u) => u + 1), 1000);
    const id2 = window.setInterval(() => setLatency(14 + Math.round(Math.random() * 9)), 3000);
    return () => {
      window.clearInterval(id);
      window.clearInterval(id2);
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.6, delay: 0.5 }}
      className="flex h-[56px] shrink-0 items-center justify-between gap-4 overflow-x-auto border-t border-gt-line px-6 font-mono text-[10px] uppercase tracking-label text-gt-dim"
    >
      <div className="flex items-center gap-5 whitespace-nowrap">
        <span>GROUNDTRUTH SYSTEMS · BUILD 7741.3</span>
        <span className="hidden md:inline">CORE <span className="text-gt-mist">GT-NEXUS v4.2.1</span></span>
        <span className="hidden lg:inline">REGION EU-CENTRAL RELAY 3</span>
        <span>SESSION UPTIME <span className="tabular-nums text-gt-mist">{fmt(uptime)}</span></span>
        <span className="hidden sm:inline">LATENCY <span className="tabular-nums text-gt-mist">{latency} MS</span></span>
      </div>
      <span className="relative flex items-center gap-2 whitespace-nowrap text-gt-teal">
        <span className="relative inline-flex h-2 w-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-gt-teal/60 [animation-duration:6s]" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-gt-teal" />
        </span>
        ALL SYSTEMS NOMINAL ◈
      </span>
    </motion.div>
  );
}
