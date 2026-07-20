/**
 * Anomalies — Anomaly Ranking module `/anomalies` (anomalies.md).
 * Left: filter rail + geo constellation map (tier-colored pulse nodes,
 * 8km filaments, scroll zoom). Right 380px: FLIP-sorted holographic
 * anomaly cards. Dossier drawer overlays the column on selection;
 * batch bar + compare modal for checked cards. Arrow-key navigation:
 * ↑/↓ moves through the ranked list, ↵ opens the dossier, Esc closes.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import AnomalyCard from '@/components/anomalies/AnomalyCard';
import BatchBar, { CompareModal } from '@/components/anomalies/BatchBar';
import ConstellationMap from '@/components/anomalies/ConstellationMap';
import DossierDrawer from '@/components/anomalies/DossierDrawer';
import FilterRail from '@/components/anomalies/FilterRail';
import type { SortKey } from '@/components/anomalies/FilterRail';
import type { CandidateType } from '@/components/anomalies/data';
import {
  CANDIDATES,
  candidateById,
  downloadGeoJSON,
  ensureStoreSeeded,
  tierOf,
} from '@/components/anomalies/data';
import { useMission } from '@/store/mission';

export default function Anomalies() {
  const missionId = useMission((s) => s.missionId);
  const selectedCandidateId = useMission((s) => s.selectedCandidateId);
  const selectCandidate = useMission((s) => s.selectCandidate);

  const [activeTypes, setActiveTypes] = useState<Set<CandidateType>>(new Set());
  const [threshold, setThreshold] = useState(40);
  const [sort, setSort] = useState<SortKey>('confidence');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [compareOpen, setCompareOpen] = useState(false);
  const [addedFlash, setAddedFlash] = useState(false);
  const [includeIds, setIncludeIds] = useState<Set<string>>(
    () => new Set(CANDIDATES.filter((c) => tierOf(c) === 1).map((c) => c.id)),
  );

  // seed the shared mission store with the canonical 8 when empty
  useEffect(() => {
    ensureStoreSeeded();
  }, []);

  /* ── derived list: filter → sort (FLIP glide handled by card layout) ── */
  const visible = useMemo(() => {
    const list = CANDIDATES.filter(
      (c) => (activeTypes.size === 0 || activeTypes.has(c.type)) && c.confidence >= threshold,
    );
    return [...list].sort((a, b) =>
      sort === 'confidence'
        ? b.confidence - a.confidence
        : sort === 'depth'
          ? a.depthM - b.depthM
          : b.volumeM3 - a.volumeM3,
    );
  }, [activeTypes, threshold, sort]);

  const visibleIds = useMemo(() => new Set(visible.map((c) => c.id)), [visible]);
  const belowThreshold = useMemo(
    () => CANDIDATES.filter((c) => c.confidence < threshold).length,
    [threshold],
  );

  const selected = candidateById(selectedCandidateId);
  const selectedRank = selected
    ? (visible.findIndex((c) => c.id === selected.id) + 1 ||
        CANDIDATES.findIndex((c) => c.id === selected.id) + 1)
    : 0;

  /* ── handlers ── */
  const onToggleType = useCallback((t: CandidateType | 'ALL') => {
    setActiveTypes((prev) => {
      if (t === 'ALL') return new Set();
      const next = new Set(prev);
      if (next.has(t)) next.delete(t);
      else next.add(t);
      return next;
    });
  }, []);

  const onToggleCheck = useCallback((id: string) => {
    setCheckedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const onToggleInclude = useCallback((id: string) => {
    setIncludeIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const checkedCandidates = useMemo(
    () =>
      [...checkedIds]
        .map((id) => candidateById(id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c))
        .sort((a, b) => b.confidence - a.confidence)
        .slice(0, 3),
    [checkedIds],
  );

  /* ── keyboard navigation (design.md §12: arrows + Esc) ── */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;

      if (e.key === 'Escape') {
        if (compareOpen) setCompareOpen(false);
        else if (selectedCandidateId) selectCandidate(null);
        else setCheckedIds(new Set());
        return;
      }
      if (visible.length === 0) return;

      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const dir = e.key === 'ArrowDown' ? 1 : -1;
        const cur = focusId ? visible.findIndex((c) => c.id === focusId) : -1;
        const next = visible[(cur + dir + visible.length) % visible.length] ?? visible[0];
        setFocusId(next.id);
        setHoveredId(next.id);
        document.getElementById(`anm-card-${next.id}`)?.scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter' && focusId) {
        e.preventDefault();
        selectCandidate(focusId);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [visible, focusId, compareOpen, selectedCandidateId, selectCandidate]);

  return (
    <div className="flex h-[calc(100dvh-44px-30px)] flex-col overflow-hidden xl:flex-row">
      {/* ── left: filter rail + constellation stage ── */}
      <section className="relative flex min-h-[44vh] flex-1 flex-col xl:min-h-0">
        <FilterRail
          missionId={missionId}
          activeTypes={activeTypes}
          onToggleType={onToggleType}
          threshold={threshold}
          onThreshold={setThreshold}
          sort={sort}
          onSort={setSort}
        />
        <ConstellationMap
          className="min-h-0 flex-1"
          candidates={CANDIDATES}
          visibleIds={visibleIds}
          hoveredId={hoveredId}
          selectedId={selectedCandidateId}
          onHover={setHoveredId}
          onSelect={selectCandidate}
        />
        <AnimatePresence>
          {checkedIds.size > 0 && (
            <BatchBar
              key="batchbar"
              count={checkedIds.size}
              onAddAll={() => {
                setIncludeIds((prev) => new Set([...prev, ...checkedIds]));
                setCheckedIds(new Set());
                setAddedFlash(true);
                window.setTimeout(() => setAddedFlash(false), 1600);
              }}
              onExport={() => downloadGeoJSON(checkedCandidates, 'GT-OP-7741_selected.geojson')}
              onCompare={() => setCompareOpen(true)}
              onClear={() => setCheckedIds(new Set())}
            />
          )}
        </AnimatePresence>
        {addedFlash && (
          <div className="pointer-events-none absolute bottom-16 left-1/2 z-30 -translate-x-1/2 font-mono text-[10px] uppercase tracking-[0.18em] text-gt-gold">
            ADDED TO REPORT ◈
          </div>
        )}
      </section>

      {/* ── right: ranking column + dossier drawer overlay ── */}
      <aside className="relative flex min-h-0 w-full flex-1 flex-col border-t border-gt-line bg-gt-abyss/40 xl:w-[380px] xl:flex-none xl:border-l xl:border-t-0">
        <div className="flex items-center justify-between border-b border-gt-line px-4 py-3">
          <span className="font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
            {'// RANKED CANDIDATES'}
          </span>
          <span className="font-mono text-[13px] font-medium tabular-nums text-gt-gold">
            {String(visible.length).padStart(2, '0')}
          </span>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-3 max-xl:flex max-xl:gap-2.5 max-xl:overflow-x-auto max-xl:overflow-y-hidden">
          <div className="flex flex-col gap-2.5 max-xl:flex-row">
            <AnimatePresence mode="popLayout">
              {visible.map((c, i) => (
                <div key={c.id} id={`anm-card-${c.id}`} className="max-xl:w-[330px] max-xl:shrink-0">
                  <AnomalyCard
                    candidate={c}
                    rank={i + 1}
                    index={i}
                    active={selectedCandidateId === c.id}
                    hovered={hoveredId === c.id}
                    checked={checkedIds.has(c.id)}
                    onHover={setHoveredId}
                    onSelect={selectCandidate}
                    onToggleCheck={onToggleCheck}
                  />
                </div>
              ))}
            </AnimatePresence>
            {visible.length === 0 && (
              <div className="px-2 py-8 text-center font-mono text-[10px] uppercase tracking-[0.18em] text-gt-dim">
                NO CANDIDATES ABOVE THRESHOLD
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-gt-line px-4 py-2 max-xl:hidden">
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-gt-dim">
            {belowThreshold > 0
              ? `${belowThreshold} CANDIDATE${belowThreshold > 1 ? 'S' : ''} BELOW THRESHOLD`
              : 'ALL CANDIDATES ABOVE THRESHOLD'}
          </span>
          <span className="font-mono text-[9px] tracking-[0.14em] text-gt-dim">↑↓ · ↵ · ESC</span>
        </div>

        <AnimatePresence>
          {selected && (
            <DossierDrawer
              key="dossier"
              candidate={selected}
              rank={selectedRank}
              includeInReport={includeIds.has(selected.id)}
              onToggleInclude={onToggleInclude}
              onClose={() => selectCandidate(null)}
            />
          )}
        </AnimatePresence>
      </aside>

      <AnimatePresence>
        {compareOpen && checkedCandidates.length >= 2 && (
          <CompareModal key="compare" candidates={checkedCandidates} onClose={() => setCompareOpen(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
