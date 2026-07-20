/**
 * AuditLedger — integrity.md §4: tamper-evident hash-chain ledger. Each row is
 * a chain link: index + gold vertical chain-line with node, cyan timestamp,
 * actor chip (SYSTEM teal / OPERATOR cyan / MODEL gold), action, hash fragment
 * with hover tooltip (full hash + PREV → CURR linkage). 12 scripted rows;
 * LOAD EARLIER BLOCKS appends history; a SYSTEM heartbeat attestation arrives
 * every ~20s at the top with a gold flash — the chain feels alive.
 */
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import HoloPanel from '@/components/HoloPanel';
import { GhostButton } from '@/components/settings/controls';
import { cn } from '@/lib/utils';

type Actor = 'SYSTEM' | 'OPERATOR' | 'MODEL';

interface LedgerRow {
  id: string;
  idx: number;
  ts: string;
  actor: Actor;
  action: string;
  hash: string;
  fresh?: boolean;
}

const HEX = '0123456789ABCDEF';
function makeHash(seed?: number) {
  let h = '0x';
  for (let i = 0; i < 40; i++) h += HEX[(seed !== undefined ? (seed * 7 + i * 13) : Math.floor(Math.random() * 16)) % 16];
  return h;
}
const shortHash = (h: string) => `${h.slice(0, 6)}…${h.slice(-4)}`;

function utcStamp(offsetMin = 0) {
  const d = new Date(Date.now() - offsetMin * 60000);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())}Z`;
}

const SCRIPTED: [string, Actor, string][] = [
  ['2025-07-18 04:53:11Z', 'SYSTEM', 'Evidence package compiled & sealed'],
  ['2025-07-18 04:51:02Z', 'OPERATOR', 'Export bundle GT-OP-7741 dispatched'],
  ['2025-07-18 04:48:37Z', 'MODEL', 'Candidate ANM-C1-014 promoted to Tier-1'],
  ['2025-07-18 04:44:19Z', 'SYSTEM', 'Report RPT-7741-03 generated & hashed'],
  ['2025-07-18 04:39:55Z', 'OPERATOR', 'Depth lens sweep 0–60 m completed'],
  ['2025-07-18 04:31:08Z', 'MODEL', 'Fusion pass 3/3 converged — Δ 0.002'],
  ['2025-07-18 04:22:44Z', 'SYSTEM', 'Layer stack re-anchored to DEM·EU tile 7741'],
  ['2025-07-18 04:15:29Z', 'OPERATOR', 'Scan GT-OP-7741 initiated'],
  ['2025-07-18 04:12:03Z', 'SYSTEM', 'SAR-2 stack aligned — 14 frames'],
  ['2025-07-18 04:05:51Z', 'MODEL', 'Inference window opened — AOI N-31 sector'],
  ['2025-07-18 04:01:22Z', 'OPERATOR', 'AOI designated GT-OP-7741'],
  ['2025-07-18 03:58:40Z', 'SYSTEM', 'Model GT-NEXUS v4.2.1 anchored to session'],
];

const EARLIER_ACTIONS: [Actor, string][] = [
  ['SYSTEM', 'Ground-truth site GTS-209 cross-validated'],
  ['MODEL', 'Spectral head 9 recalibrated — drift absorbed'],
  ['OPERATOR', 'Mission GT-OP-7740 archived'],
  ['SYSTEM', 'Checkpoint snapshot sealed to cold storage'],
  ['MODEL', 'Nightly self-audit passed — 0 anomalies'],
  ['SYSTEM', 'Relay EU-CENTRAL-3 handshake re-attested'],
];

const ACTOR_STYLE: Record<Actor, string> = {
  SYSTEM: 'border-gt-teal/50 text-gt-teal bg-gt-teal/10',
  OPERATOR: 'border-gt-cyan/50 text-gt-cyan bg-gt-cyan/10',
  MODEL: 'border-gt-gold/50 text-gt-gold bg-gt-gold/10',
};

export default function AuditLedger({ className }: { className?: string }) {
  const [rows, setRows] = useState<LedgerRow[]>(() =>
    SCRIPTED.map(([ts, actor, action], i) => ({
      id: `init-${i}`,
      idx: 2847 - i,
      ts,
      actor,
      action,
      hash: makeHash(i + 3),
    })),
  );
  const [blocks, setBlocks] = useState(2847);
  const topIdx = useRef(2847);
  const bottomIdx = useRef(2836);
  const hbCount = useRef(0);

  /* heartbeat attestation every ~20s — slides in at top with a gold flash */
  useEffect(() => {
    const id = window.setInterval(() => {
      hbCount.current += 1;
      topIdx.current += 1;
      const row: LedgerRow = {
        id: `hb-${hbCount.current}`,
        idx: topIdx.current,
        ts: utcStamp(),
        actor: 'SYSTEM',
        action: 'Heartbeat attestation — chain head re-signed',
        hash: makeHash(),
        fresh: true,
      };
      setRows((r) => [row, ...r].slice(0, 24));
      setBlocks((b) => b + 1);
    }, 20000);
    return () => window.clearInterval(id);
  }, []);

  const loadEarlier = () => {
    const older: LedgerRow[] = EARLIER_ACTIONS.map(([actor, action]) => {
      bottomIdx.current -= 1;
      return {
        id: `old-${bottomIdx.current}`,
        idx: bottomIdx.current,
        ts: utcStamp(38 + (2847 - bottomIdx.current) * 6),
        actor,
        action,
        hash: makeHash(2847 - bottomIdx.current),
      };
    });
    setRows((r) => [...r, ...older]);
  };

  return (
    <HoloPanel
      title="AUDIT LEDGER — TAMPER-EVIDENT CHAIN"
      metric={
        <span className="flex items-center gap-3">
          <span className="font-mono text-[13px] font-medium tabular-nums text-gt-gold">
            {blocks.toLocaleString('en-US')} BLOCKS
          </span>
          <GhostButton className="px-2 py-1 text-[9px]">EXPORT LEDGER ⭳</GhostButton>
        </span>
      }
      className={className}
      bodyClassName="px-0 py-2"
    >
      <div className="max-h-[340px] overflow-y-auto pr-1">
        {rows.map((row, i) => (
          <motion.div
            key={row.id}
            layout="position"
            initial={{ opacity: 0, y: row.fresh ? -12 : 10 }}
            animate={{
              opacity: 1,
              y: 0,
              backgroundColor: row.fresh
                ? ['rgba(217,180,91,0.14)', 'rgba(217,180,91,0.14)', 'rgba(217,180,91,0)']
                : 'rgba(217,180,91,0)',
            }}
            transition={{
              duration: row.fresh ? 1.5 : 0.5,
              delay: row.fresh ? 0 : Math.min(i, 12) * 0.04,
              ease: [0.16, 1, 0.3, 1],
              layout: { duration: 0.4, ease: [0.16, 1, 0.3, 1] },
            }}
            className="group relative flex items-center gap-3 py-2.5 pl-12 pr-4 transition-colors duration-150 hover:bg-gt-slate/50"
          >
            {/* chain spine: 1px gold vertical line + node */}
            <span
              aria-hidden
              className="absolute bottom-0 left-[26px] w-px bg-gt-gold/25"
              style={{ top: i === 0 ? '50%' : 0 }}
            />
            <span
              aria-hidden
              className="absolute left-[23px] top-1/2 h-[7px] w-[7px] -translate-y-1/2 rounded-full border border-gt-gold bg-gt-void"
            />
            {/* link index */}
            <span className="w-9 shrink-0 font-mono text-[10px] tabular-nums text-gt-dim">#{row.idx}</span>
            {/* timestamp */}
            <span className="hidden w-[132px] shrink-0 font-mono text-[10px] tabular-nums text-gt-cyan/90 sm:inline">
              {row.ts}
            </span>
            {/* actor chip */}
            <span
              className={cn(
                'w-[74px] shrink-0 rounded-chip border px-1.5 py-0.5 text-center font-mono text-[8.5px] font-medium uppercase tracking-label',
                ACTOR_STYLE[row.actor],
              )}
            >
              {row.actor}
            </span>
            {/* action */}
            <span className="min-w-0 flex-1 truncate text-[12.5px] text-gt-platinum/85">{row.action}</span>
            {/* hash fragment + hover tooltip */}
            <span className="group/hash relative shrink-0">
              <span className="cursor-default font-mono text-[10px] tabular-nums text-gt-dim transition-colors duration-150 group-hover/hash:text-gt-gold">
                {shortHash(row.hash)}
              </span>
              <span className="pointer-events-none absolute bottom-full right-0 z-30 mb-1.5 hidden w-[248px] rounded-chip border border-gt-line bg-gt-abyss/95 p-2.5 shadow-holo-glow group-hover/hash:block">
                <span className="block break-all font-mono text-[9.5px] leading-relaxed text-gt-gold">{row.hash}</span>
                <span className="mt-1.5 block font-mono text-[8.5px] uppercase tracking-label text-gt-dim">
                  PREV {shortHash(makeHash(row.idx - 1))} → CURR {shortHash(row.hash)}
                </span>
              </span>
            </span>
          </motion.div>
        ))}

        {/* load earlier */}
        <div className="flex justify-center py-2">
          <GhostButton onClick={loadEarlier} className="text-[9px]">
            LOAD EARLIER BLOCKS
          </GhostButton>
        </div>
      </div>
    </HoloPanel>
  );
}
