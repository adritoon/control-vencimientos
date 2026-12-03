'use client';

import React from 'react';
import { DoorOpen, Snowflake } from 'lucide-react';
import { ShelfLevel, StoreZone } from '@/lib/types';

interface ZoneStats {
  red: number;
  yellow: number;
  total: number;
}

interface StoreCroquisProps {
  zones: StoreZone[];
  levels: ShelfLevel[];
  zoneStats: Record<string, ZoneStats>;
  onSelectZone: (zoneId: string) => void;
}

const MAPPED_ZONE_IDS = new Set([
  'z-galletas',
  'z-frugos',
  'z-aguas',
  'z-panes',
  'z-leches',
  'z-snacks',
  'z-gaseosas',
  'z-embutidos',
  'z-lacteos',
  'z-pollo-carnes',
  'z-cajas',
]);

interface CroquisBlockProps {
  zone?: StoreZone;
  stats?: ZoneStats;
  levelCount?: number;
  onSelect: (zoneId: string) => void;
  subtitle?: string;
  className?: string;
  compact?: boolean;
}

function CroquisBlock({
  zone,
  stats,
  levelCount = 0,
  onSelect,
  subtitle,
  className = '',
  compact = false,
}: CroquisBlockProps) {
  if (!zone) return null;

  const st = stats || { red: 0, yellow: 0, total: 0 };

  const statusStyle =
    st.red > 0
      ? 'bg-red-950/60 border-red-500/80 hover:border-red-400 shadow-[0_0_16px_rgba(239,68,68,0.2)]'
      : st.yellow > 0
      ? 'bg-amber-950/45 border-amber-500/70 hover:border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.15)]'
      : st.total > 0
      ? 'bg-emerald-950/25 border-emerald-500/40 hover:border-emerald-400/70'
      : 'bg-zinc-900/90 border-zinc-700/70 hover:border-zinc-500';

  return (
    <button
      type="button"
      onClick={() => onSelect(zone.id)}
      title={`${zone.name} (${levelCount} ${levelCount === 1 ? 'nivel' : 'niveles'})`}
      className={`group relative w-full rounded-xl border text-left transition-all active:scale-[0.96] flex flex-col justify-between ${
        compact ? 'p-2 min-h-[68px]' : 'p-2.5 min-h-[78px]'
      } ${statusStyle} ${className}`}
    >
      <div className="flex items-start justify-between gap-1 w-full">
        <span className={`${compact ? 'text-lg' : 'text-xl'} leading-none`}>{zone.emoji}</span>
        <div className="flex flex-wrap justify-end gap-0.5">
          {st.red > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-black leading-none">
              {st.red}🔴
            </span>
          )}
          {st.yellow > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-black text-[10px] font-black leading-none">
              {st.yellow}🟡
            </span>
          )}
          {st.red === 0 && st.yellow === 0 && st.total > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-bold leading-none">
              {st.total} OK
            </span>
          )}
        </div>
      </div>

      <div className="mt-1.5 min-w-0">
        <div className="text-[11px] font-black text-white leading-tight break-words">
          {zone.name}
        </div>
        {subtitle && (
          <div className="text-[9px] text-zinc-400 leading-tight mt-0.5 truncate">
            {subtitle}
          </div>
        )}
      </div>
    </button>
  );
}

export function StoreCroquis({ zones, levels, zoneStats, onSelectZone }: StoreCroquisProps) {
  const zoneById = new Map(zones.map((z) => [z.id, z]));
  const levelCounts = new Map<string, number>();
  for (const lvl of levels) {
    levelCounts.set(lvl.zoneId, (levelCounts.get(lvl.zoneId) || 0) + 1);
  }

  const extraZones = zones
    .filter((z) => !MAPPED_ZONE_IDS.has(z.id))
    .sort((a, b) => a.order - b.order);

  const getProps = (id: string, subtitle?: string) => ({
    zone: zoneById.get(id),
    stats: zoneStats[id],
    levelCount: levelCounts.get(id) || 0,
    onSelect: onSelectZone,
    subtitle,
  });

  return (
    <div className="space-y-3">
      {/* Leyenda rápida */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-zinc-400">
        <span>Toca cualquier mueble o vitrina para abrir sus niveles</span>
        <div className="flex items-center gap-2 font-semibold">
          <span className="text-red-400">🔴 Urgente</span>
          <span className="text-amber-300">🟡 Próx.</span>
          <span className="text-emerald-400">🟢 OK</span>
        </div>
      </div>

      {/* Plano arquitectónico de la tienda */}
      <div className="relative rounded-3xl border-2 border-zinc-800 bg-zinc-950 p-3 shadow-inner overflow-hidden">
        {/* Etiqueta Pared del Fondo */}
        <div className="flex items-center justify-center mb-2">
          <span className="px-2.5 py-0.5 rounded-full bg-zinc-900 border border-zinc-800 text-[9px] font-bold tracking-widest uppercase text-zinc-500">
            Pared del Fondo
          </span>
        </div>

        {/* FILA FONDO: Galletas | Frugos | Aguas */}
        <div className="grid grid-cols-3 gap-2">
          <CroquisBlock {...getProps('z-galletas', 'Esq. sup. izq.')} compact />
          <CroquisBlock {...getProps('z-frugos', 'Fondo izq.')} compact />
          <CroquisBlock {...getProps('z-aguas', 'Fondo der.')} compact />
        </div>

        {/* Pasillo trasero */}
        <div className="my-2 flex items-center gap-2 px-2">
          <div className="h-px flex-1 border-t border-dashed border-zinc-800" />
          <span className="text-[9px] uppercase tracking-wider text-zinc-600 font-semibold">
            Pasillo fondo
          </span>
          <div className="h-px flex-1 border-t border-dashed border-zinc-800" />
        </div>

        {/* ÁREA CENTRAL (4 columnas: Pared Izq | Góndola Izq | Góndola Der | Vitrina Fría) */}
        <div className="grid grid-cols-4 gap-2 items-stretch">
          {/* Columna 1: Pared Izquierda (Panadería cerca a entrada) */}
          <div className="flex flex-col justify-between gap-2">
            <div className="flex-1 rounded-xl border border-dashed border-zinc-800/80 bg-zinc-900/20 flex items-center justify-center p-1 text-center">
              <span className="text-[9px] text-zinc-600 font-medium leading-tight">
                Pasillo
                <br />
                izq.
              </span>
            </div>
            <CroquisBlock
              {...getProps('z-panes', 'Pared izq.')}
              className="min-h-[112px]"
              compact
            />
          </div>

          {/* Columna 2: Góndola Central Izq (Snacks) + Góndola frente a Panes (Leches) */}
          <div className="flex flex-col justify-between gap-2">
            <CroquisBlock
              {...getProps('z-snacks', 'Góndola izq.')}
              className="flex-1"
              compact
            />
            <CroquisBlock
              {...getProps('z-leches', 'Frente a panes')}
              className="flex-1"
              compact
            />
          </div>

          {/* Columna 3: Góndola Central Der (Gaseosas) */}
          <div className="flex flex-col">
            <CroquisBlock
              {...getProps('z-gaseosas', 'Góndola der.')}
              className="flex-1 h-full"
              compact
            />
          </div>

          {/* Columna 4: Vitrina Fría Derecha (Arriba / Centro / Abajo) */}
          <div className="rounded-2xl border border-sky-500/35 bg-sky-950/20 p-1.5 flex flex-col gap-1.5">
            <div className="flex items-center justify-center gap-1 py-0.5 text-[9px] font-black uppercase tracking-wider text-sky-300">
              <Snowflake size={10} />
              <span>Vitrina</span>
            </div>
            <CroquisBlock {...getProps('z-embutidos')} compact className="min-h-[62px]" />
            <CroquisBlock {...getProps('z-lacteos')} compact className="min-h-[62px]" />
            <CroquisBlock {...getProps('z-pollo-carnes')} compact className="min-h-[62px]" />
          </div>
        </div>

        {/* Pasillo frontal */}
        <div className="my-2 flex items-center gap-2 px-2">
          <div className="h-px flex-1 border-t border-dashed border-zinc-800" />
          <span className="text-[9px] uppercase tracking-wider text-zinc-600 font-semibold">
            Pasillo frontal
          </span>
          <div className="h-px flex-1 border-t border-dashed border-zinc-800" />
        </div>

        {/* FILA ENTRADA Y CAJAS */}
        <div className="grid grid-cols-4 gap-2 items-stretch">
          <div className="col-span-2 rounded-xl border-2 border-dashed border-lime-500/40 bg-lime-950/15 flex flex-col items-center justify-center gap-1 py-3 px-2">
            <div className="flex items-center gap-1.5 text-lime-400 font-black text-xs tracking-wide uppercase">
              <DoorOpen size={16} />
              <span>Entrada</span>
            </div>
            <span className="text-[9px] text-zinc-400">Acceso principal</span>
          </div>

          <div className="col-span-2">
            <CroquisBlock
              {...getProps('z-cajas', 'Mostrador de cajas')}
              className="h-full"
              compact
            />
          </div>
        </div>
      </div>

      {/* Zonas personalizadas extra que agregue el usuario */}
      {extraZones.length > 0 && (
        <div className="space-y-2 pt-1">
          <p className="text-xs font-bold text-zinc-400 uppercase tracking-wider px-1">
            Otras zonas agregadas
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {extraZones.map((zone) => (
              <CroquisBlock
                key={zone.id}
                zone={zone}
                stats={zoneStats[zone.id]}
                levelCount={levelCounts.get(zone.id) || 0}
                onSelect={onSelectZone}
                subtitle={zone.locationNote || undefined}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
