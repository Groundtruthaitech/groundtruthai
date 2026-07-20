/**
 * FormatPanel — export.md §2: format matrix (per-artifact segmented toggles),
 * destination radio cards, SEAL BUNDLE integrity toggle, and the ASSEMBLE
 * BUNDLE charge button (full width). Panel emerges 150ms delayed.
 */
import { useState } from 'react';
import HoloPanel from '@/components/HoloPanel';
import ChargeButton from '@/components/ChargeButton';
import IntegritySeal from '@/components/IntegritySeal';
import { ControlRow, SegmentedControl, ToggleNode } from '@/components/settings/controls';
import { cn } from '@/lib/utils';

type PolyFormat = 'GEOJSON' | 'SHAPEFILE' | 'KML';
type RasterFormat = 'GEOTIFF' | 'COG';
type MeshFormat = 'GLB' | 'OBJ' | 'PLY';
type LedgerFormat = 'JSON' | 'PDF-A';
type Destination = 'DIRECT DOWNLOAD' | 'SECURE LINK' | 'API PUSH';

const DEST_SUB: Record<Destination, string> = {
  'DIRECT DOWNLOAD': 'local machine',
  'SECURE LINK': 'expires 72h, sealed',
  'API PUSH': 'endpoint configured — POST /artifacts',
};

interface FormatPanelProps {
  onAssemble: () => void;
  assembledOnce: boolean;
  assembling: boolean;
  className?: string;
}

export default function FormatPanel({ onAssemble, assembledOnce, assembling, className }: FormatPanelProps) {
  const [polygons, setPolygons] = useState<PolyFormat>('GEOJSON');
  const [rasters, setRasters] = useState<RasterFormat>('GEOTIFF');
  const [mesh, setMesh] = useState<MeshFormat>('GLB');
  const [ledger, setLedger] = useState<LedgerFormat>('JSON');
  const [destination, setDestination] = useState<Destination>('DIRECT DOWNLOAD');
  const [sealBundle, setSealBundle] = useState(true);

  return (
    <HoloPanel title="FORMAT MATRIX" delay={150} shimmer className={className}>
      <div className="flex flex-col gap-5">
        {/* format matrix */}
        <div className="flex flex-col gap-4">
          <ControlRow label="POLYGONS">
            <SegmentedControl id="fmt-poly" options={['GEOJSON', 'SHAPEFILE', 'KML'] as const} value={polygons} onChange={setPolygons} />
          </ControlRow>
          <ControlRow label="RASTERS">
            <SegmentedControl id="fmt-raster" options={['GEOTIFF', 'COG'] as const} value={rasters} onChange={setRasters} />
          </ControlRow>
          <ControlRow label="3D">
            <SegmentedControl id="fmt-mesh" options={['GLB', 'OBJ', 'PLY'] as const} value={mesh} onChange={setMesh} />
          </ControlRow>
          <ControlRow label="LEDGER">
            <SegmentedControl id="fmt-ledger" options={['JSON', 'PDF-A'] as const} value={ledger} onChange={setLedger} />
          </ControlRow>
        </div>

        {/* destination */}
        <div className="border-t border-gt-line pt-4">
          <div className="mb-2.5 font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
            {'// DESTINATION'}
          </div>
          <div className="flex flex-col gap-2" role="radiogroup">
            {(Object.keys(DEST_SUB) as Destination[]).map((d) => {
              const active = destination === d;
              return (
                <button
                  key={d}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setDestination(d)}
                  className={cn(
                    'flex items-center gap-3 rounded-chip border px-3 py-2.5 text-left transition-all duration-micro',
                    active
                      ? 'border-gt-cyan/60 bg-gt-cyan/5 shadow-holo-glow'
                      : 'border-gt-line hover:border-gt-line-glow hover:bg-gt-slate/40',
                  )}
                >
                  <span
                    className={cn(
                      'relative flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border transition-colors duration-micro',
                      active ? 'border-gt-cyan' : 'border-gt-dim',
                    )}
                  >
                    {active && <span className="h-1.5 w-1.5 animate-node-breathe rounded-full bg-gt-cyan [animation-duration:1.6s]" />}
                  </span>
                  <span className="min-w-0">
                    <span className={cn('block font-mono text-[10px] font-medium uppercase tracking-label', active ? 'text-gt-cyan' : 'text-gt-mist')}>
                      {d}
                    </span>
                    <span className="mt-0.5 block font-mono text-[9px] text-gt-dim">{DEST_SUB[d]}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* integrity */}
        <div className="border-t border-gt-line pt-4">
          <div className="mb-2.5 font-mono text-[10px] font-medium uppercase tracking-label text-gt-mist">
            {'// INTEGRITY'}
          </div>
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <ToggleNode
                checked={sealBundle}
                onChange={setSealBundle}
                accent="gold"
                label="SEAL BUNDLE WITH CHAIN HASH"
                note="Manifest signed at block head."
              />
            </div>
            <IntegritySeal size={28} state="verified" className={sealBundle ? '' : 'opacity-25 grayscale'} />
          </div>
        </div>

        {/* assemble */}
        <ChargeButton
          label={assembling ? 'ASSEMBLING…' : assembledOnce ? 'RE-ASSEMBLE ▸' : 'ASSEMBLE BUNDLE ▸'}
          onCharge={onAssemble}
          idleDash={!assembling}
          className={cn('w-full', assembling && 'pointer-events-none opacity-60')}
        />
      </div>
    </HoloPanel>
  );
}
