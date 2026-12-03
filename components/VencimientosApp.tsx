'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Copy,
  Edit3,
  ExternalLink,
  History,
  Home,
  Layers,
  LayoutGrid,
  Lock,
  Map as MapIcon,
  MessageCircle,
  Plus,
  RefreshCw,
  Settings,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  formatYmdNumeric,
  formatYmdShort,
  getBatchStatus,
  MASS_RULES,
  MASS_RULES_LIST,
} from '@/lib/massRules';
import { ExpiryBatch, RuleId, ShelfLevel, StoreData, StoreZone, TrackItem } from '@/lib/types';
import { DateTouchModal } from './DateTouchModal';
import { StoreCroquis } from './StoreCroquis';

type MainTab = 'hoy' | 'zonas' | 'reglas';
type HoyFilter = 'urgent' | 'upcoming' | 'all';

interface EnrichedBatch {
  batch: ExpiryBatch;
  item: TrackItem;
  zone: StoreZone;
  level: ShelfLevel;
  urgency: 'expired' | 'retire_today' | 'warning' | 'ok';
  daysUntilRetire: number;
  statusLabel: string;
}

export function VencimientosApp() {
  const [loading, setLoading] = useState(true);
  const [requiresPin, setRequiresPin] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [storeData, setStoreData] = useState<StoreData | null>(null);
  const [todayLima, setTodayLima] = useState<string>('');
  const [whatsappConfigured, setWhatsappConfigured] = useState(false);

  const [activeTab, setActiveTab] = useState<MainTab>('hoy');
  const [hoyFilter, setHoyFilter] = useState<HoyFilter>('urgent');
  const [zonasView, setZonasView] = useState<'croquis' | 'lista'>('croquis');
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);

  const [toast, setToast] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);

  // Modales
  const [dateModalItem, setDateModalItem] = useState<TrackItem | null>(null);
  const [batchActionTarget, setBatchActionTarget] = useState<{
    batch: ExpiryBatch;
    item: TrackItem;
    zone?: StoreZone;
    level?: ShelfLevel;
  } | null>(null);

  // Modal Agregar/Editar Ítem
  const [itemModal, setItemModal] = useState<{
    mode: 'add' | 'edit';
    zoneId: string;
    levelId: string;
    itemId?: string;
    name: string;
    ruleId: RuleId;
  } | null>(null);

  // Modal Agregar/Editar Nivel
  const [levelModal, setLevelModal] = useState<{
    mode: 'add' | 'edit';
    zoneId: string;
    levelId?: string;
    name: string;
    defaultRuleId: RuleId;
  } | null>(null);

  // Modal Agregar Zona
  const [zoneModal, setZoneModal] = useState<{
    name: string;
    emoji: string;
    locationNote: string;
    defaultRuleId: RuleId;
  } | null>(null);

  // Modal WhatsApp Report Preview
  const [whatsappModal, setWhatsappModal] = useState<{
    text: string;
    sentAuto: boolean;
    note: string;
  } | null>(null);

  const showToast = useCallback((text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const loadStore = useCallback(async () => {
    try {
      const authRes = await fetch('/api/auth', { cache: 'no-store' });
      const authJson = await authRes.json();
      setRequiresPin(Boolean(authJson.requiresPin));
      setAuthenticated(Boolean(authJson.authenticated));

      if (!authJson.authenticated) {
        setLoading(false);
        return;
      }

      const res = await fetch('/api/store', { cache: 'no-store' });
      if (res.status === 401) {
        setAuthenticated(false);
        setLoading(false);
        return;
      }
      const json = await res.json();
      if (json.success) {
        setStoreData(json.data);
        setTodayLima(json.todayLima);
        setWhatsappConfigured(Boolean(json.whatsappConfigured));
      }
    } catch {
      showToast('Error de conexión con el servidor', 'err');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadStore();
  }, [loadStore]);

  const mutateStore = useCallback(
    async (payload: Record<string, any>, successMsg?: string) => {
      try {
        const res = await fetch('/api/store', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          showToast(json.error || 'No se pudo guardar', 'err');
          return false;
        }
        setStoreData(json.data);
        if (successMsg) showToast(successMsg, 'ok');
        return true;
      } catch {
        showToast('Error de red al guardar', 'err');
        return false;
      }
    },
    [showToast]
  );

  const handlePinKey = async (digit: string) => {
    if (pinInput.length >= 8) return;
    const next = pinInput + digit;
    setPinInput(next);
    setPinError('');

    if (next.length >= 4) {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: next }),
      });
      if (res.ok) {
        setAuthenticated(true);
        setPinInput('');
        setLoading(true);
        loadStore();
      }
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pin: pinInput }),
    });
    if (res.ok) {
      setAuthenticated(true);
      setPinInput('');
      setLoading(true);
      loadStore();
    } else {
      setPinError('PIN incorrecto');
      setPinInput('');
    }
  };

  const handleTriggerWhatsapp = async () => {
    try {
      const res = await fetch('/api/whatsapp/notify', { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        setWhatsappModal({
          text: json.messageText,
          sentAuto: Boolean(json.whatsappSent),
          note: json.whatsappNote || '',
        });
        if (json.whatsappSent) {
          showToast('📲 Reporte enviado a tu WhatsApp');
          loadStore();
        }
      } else {
        showToast(json.error || 'Error generando reporte', 'err');
      }
    } catch {
      showToast('Error al conectar con WhatsApp API', 'err');
    }
  };

  // Procesar lotes enriquecidos + contadores por zona y nivel
  const computed = useMemo(() => {
    if (!storeData || !todayLima) {
      return {
        enrichedBatches: [] as EnrichedBatch[],
        urgentBatches: [] as EnrichedBatch[],
        upcomingBatches: [] as EnrichedBatch[],
        zoneStats: {} as Record<string, { red: number; yellow: number; total: number }>,
        levelStats: {} as Record<string, { red: number; yellow: number; total: number }>,
      };
    }

    const warnDays = storeData.settings?.warnDaysBeforeRetire ?? 3;
    const zoneMap = new Map(storeData.zones.map((z) => [z.id, z]));
    const levelMap = new Map(storeData.levels.map((l) => [l.id, l]));
    const itemMap = new Map(storeData.items.map((i) => [i.id, i]));

    const zoneStats: Record<string, { red: number; yellow: number; total: number }> = {};
    const levelStats: Record<string, { red: number; yellow: number; total: number }> = {};
    const enrichedBatches: EnrichedBatch[] = [];

    for (const batch of storeData.batches) {
      const item = itemMap.get(batch.itemId);
      if (!item) continue;
      const zone = zoneMap.get(item.zoneId);
      const level = levelMap.get(item.levelId);
      if (!zone || !level) continue;

      const st = getBatchStatus(batch.retireDateStr, warnDays, todayLima);
      enrichedBatches.push({
        batch,
        item,
        zone,
        level,
        urgency: st.urgency,
        daysUntilRetire: st.daysUntilRetire,
        statusLabel: st.statusLabel,
      });

      if (!zoneStats[zone.id]) zoneStats[zone.id] = { red: 0, yellow: 0, total: 0 };
      if (!levelStats[level.id]) levelStats[level.id] = { red: 0, yellow: 0, total: 0 };

      zoneStats[zone.id].total += 1;
      levelStats[level.id].total += 1;

      if (st.urgency === 'expired' || st.urgency === 'retire_today') {
        zoneStats[zone.id].red += 1;
        levelStats[level.id].red += 1;
      } else if (st.urgency === 'warning') {
        zoneStats[zone.id].yellow += 1;
        levelStats[level.id].yellow += 1;
      }
    }

    enrichedBatches.sort((a, b) => {
      if (a.daysUntilRetire !== b.daysUntilRetire) return a.daysUntilRetire - b.daysUntilRetire;
      if (a.zone.order !== b.zone.order) return a.zone.order - b.zone.order;
      return a.level.order - b.level.order;
    });

    const urgentBatches = enrichedBatches.filter(
      (e) => e.urgency === 'expired' || e.urgency === 'retire_today'
    );
    const upcomingBatches = enrichedBatches.filter((e) => e.urgency === 'warning');

    return { enrichedBatches, urgentBatches, upcomingBatches, zoneStats, levelStats };
  }, [storeData, todayLima]);

  const selectedZone = useMemo(
    () => storeData?.zones.find((z) => z.id === selectedZoneId) || null,
    [storeData, selectedZoneId]
  );

  const selectedZoneLevels = useMemo(() => {
    if (!storeData || !selectedZoneId) return [];
    return storeData.levels
      .filter((l) => l.zoneId === selectedZoneId)
      .sort((a, b) => a.order - b.order);
  }, [storeData, selectedZoneId]);

  const cronEndpointPreview = useMemo(() => {
    if (typeof window === 'undefined') return '/api/whatsapp/notify?secret=TU_CLAVE';
    return `${window.location.origin}/api/whatsapp/notify?secret=TU_CLAVE`;
  }, []);

  // --- Pantalla de Carga ---
  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 text-zinc-300 gap-3">
        <RefreshCw className="animate-spin text-lime-400" size={32} />
        <p className="text-sm font-medium">Cargando tienda...</p>
      </div>
    );
  }

  // --- Pantalla de PIN (si está activado en env) ---
  if (requiresPin && !authenticated) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-zinc-950 p-6">
        <div className="w-full max-w-xs bg-zinc-900 border border-zinc-800 rounded-3xl p-6 text-center space-y-5 shadow-2xl">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-lime-400/15 border border-lime-400/30 flex items-center justify-center text-lime-400">
            <Lock size={28} />
          </div>
          <div>
            <h1 className="text-xl font-black text-white">Control Vencimientos</h1>
            <p className="text-xs text-zinc-400 mt-1">Ingresa el PIN de la tienda</p>
          </div>

          <form onSubmit={handlePinSubmit} className="space-y-4">
            <div className="bg-black border border-zinc-800 rounded-xl py-3 px-4 text-2xl font-mono tracking-[0.4em] text-white min-h-[52px]">
              {pinInput ? '•'.repeat(pinInput.length) : <span className="text-zinc-600 text-sm tracking-normal">PIN</span>}
            </div>
            {pinError && <p className="text-xs text-red-400 font-bold">{pinError}</p>}

            <div className="grid grid-cols-3 gap-2">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => handlePinKey(d)}
                  className="h-14 rounded-2xl bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-white text-xl font-bold"
                >
                  {d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPinInput('')}
                className="h-14 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-400 text-xs font-bold"
              >
                Borrar
              </button>
              <button
                type="button"
                onClick={() => handlePinKey('0')}
                className="h-14 rounded-2xl bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-white text-xl font-bold"
              >
                0
              </button>
              <button
                type="submit"
                className="h-14 rounded-2xl bg-lime-400 text-black text-sm font-black"
              >
                Entrar
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  const visibleHoyList =
    hoyFilter === 'urgent'
      ? computed.urgentBatches
      : hoyFilter === 'upcoming'
      ? computed.upcomingBatches
      : computed.enrichedBatches;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 pb-24">
      {/* Toast flotante */}
      {toast && (
        <div
          className={`fixed top-3 left-1/2 -translate-x-1/2 z-[60] px-4 py-2.5 rounded-xl font-bold text-sm shadow-xl border ${
            toast.type === 'ok'
              ? 'bg-zinc-900 text-lime-300 border-lime-400/50'
              : 'bg-red-950 text-red-200 border-red-500/60'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Header superior compacto */}
      <header className="sticky top-0 z-30 bg-zinc-950/90 backdrop-blur-md border-b border-zinc-800 px-4 py-3">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-black text-white flex items-center gap-2">
              <span>🛒</span>
              <span>{storeData?.settings.storeName || 'Control Vencimientos'}</span>
            </h1>
            <p className="text-[11px] text-zinc-400">
              Hoy Lima: <span className="text-zinc-200 font-semibold">{formatYmdNumeric(todayLima)}</span>
              {storeData?.storageMode === 'local' && (
                <span className="ml-2 text-amber-400">· Modo Local</span>
              )}
            </p>
          </div>

          <button
            onClick={handleTriggerWhatsapp}
            className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
          >
            <MessageCircle size={15} />
            <span>WhatsApp</span>
          </button>
        </div>
      </header>

      <main className="max-w-2xl mx-auto p-4 space-y-4">
        {/* ============================================================
            TAB 1: HOY (SEMÁFORO DE ACCIÓN DIARIA)
           ============================================================ */}
        {activeTab === 'hoy' && (
          <>
            {/* Tarjetas resumen clicables */}
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => setHoyFilter('urgent')}
                className={`p-3 rounded-2xl border text-left transition-all ${
                  hoyFilter === 'urgent'
                    ? 'bg-red-500/20 border-red-400 ring-1 ring-red-400/50'
                    : 'bg-zinc-900 border-zinc-800'
                }`}
              >
                <p className="text-[11px] font-bold text-red-300 uppercase">Retirar Hoy</p>
                <p className="text-2xl font-black text-white mt-0.5">{computed.urgentBatches.length}</p>
              </button>

              <button
                onClick={() => setHoyFilter('upcoming')}
                className={`p-3 rounded-2xl border text-left transition-all ${
                  hoyFilter === 'upcoming'
                    ? 'bg-amber-500/20 border-amber-400 ring-1 ring-amber-400/50'
                    : 'bg-zinc-900 border-zinc-800'
                }`}
              >
                <p className="text-[11px] font-bold text-amber-300 uppercase">
                  En 1-{storeData?.settings.warnDaysBeforeRetire || 3}d
                </p>
                <p className="text-2xl font-black text-white mt-0.5">{computed.upcomingBatches.length}</p>
              </button>

              <button
                onClick={() => setHoyFilter('all')}
                className={`p-3 rounded-2xl border text-left transition-all ${
                  hoyFilter === 'all'
                    ? 'bg-lime-500/20 border-lime-400 ring-1 ring-lime-400/50'
                    : 'bg-zinc-900 border-zinc-800'
                }`}
              >
                <p className="text-[11px] font-bold text-zinc-400 uppercase">Activos</p>
                <p className="text-2xl font-black text-white mt-0.5">{computed.enrichedBatches.length}</p>
              </button>
            </div>

            {/* Botón rápido ir a registrar fechas */}
            <button
              onClick={() => {
                setSelectedZoneId(null);
                setActiveTab('zonas');
              }}
              className="w-full py-3.5 px-4 rounded-2xl bg-lime-400 hover:bg-lime-300 active:scale-[0.99] text-black font-black text-sm flex items-center justify-center gap-2 shadow-lg"
            >
              <CalendarPlus size={18} strokeWidth={2.5} />
              Registrar Nueva Fecha en Zonas / Vitrinas
            </button>

            {/* Lista de lotes filtrados */}
            {visibleHoyList.length === 0 ? (
              <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-8 text-center space-y-2">
                <CheckCircle2 className="mx-auto text-emerald-400" size={38} />
                <h2 className="text-base font-bold text-white">
                  {hoyFilter === 'urgent'
                    ? 'Nada urgente para retirar hoy'
                    : hoyFilter === 'upcoming'
                    ? 'Sin productos próximos a retirar'
                    : 'Aún no hay fechas registradas'}
                </h2>
                <p className="text-xs text-zinc-400 max-w-xs mx-auto">
                  {computed.enrichedBatches.length === 0
                    ? 'Entra a la pestaña Zonas, elige una vitrina y toca "+ Fecha" en cualquier producto.'
                    : 'Todos tus lotes registrados están dentro de su fecha segura.'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {visibleHoyList.map((entry) => {
                  const isRed = entry.urgency === 'expired' || entry.urgency === 'retire_today';
                  const isYellow = entry.urgency === 'warning';
                  const rule = MASS_RULES[entry.item.ruleId];

                  return (
                    <div
                      key={entry.batch.id}
                      className={`rounded-2xl border p-4 space-y-3 ${
                        isRed
                          ? 'bg-red-950/30 border-red-500/50'
                          : isYellow
                          ? 'bg-amber-950/20 border-amber-500/40'
                          : 'bg-zinc-900 border-zinc-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold text-zinc-300 mb-1">
                            <span className="bg-zinc-800 px-2 py-0.5 rounded-md border border-zinc-700">
                              {entry.zone.emoji} {entry.zone.name}
                            </span>
                            <span className="text-zinc-500">→</span>
                            <span className="bg-zinc-800 px-2 py-0.5 rounded-md border border-zinc-700 text-lime-300">
                              {entry.level.name}
                            </span>
                          </div>
                          <h3 className="text-base font-black text-white">{entry.item.name}</h3>
                          <p className="text-xs text-zinc-400 mt-0.5">
                            {rule.isReceiptBased ? 'Recep:' : 'FV:'}{' '}
                            <strong className="text-zinc-200">{formatYmdNumeric(entry.batch.dateStr)}</strong>
                            {' · '}Retirar:{' '}
                            <strong className={isRed ? 'text-red-300' : isYellow ? 'text-amber-300' : 'text-emerald-300'}>
                              {formatYmdNumeric(entry.batch.retireDateStr)}
                            </strong>
                            {entry.batch.note && (
                              <span className="ml-2 text-zinc-300 bg-zinc-800 px-1.5 py-0.5 rounded text-[11px]">
                                {entry.batch.note}
                              </span>
                            )}
                          </p>
                        </div>

                        <span
                          className={`text-[11px] font-black px-2.5 py-1 rounded-lg border shrink-0 ${
                            isRed
                              ? 'bg-red-500 text-white border-red-400'
                              : isYellow
                              ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          }`}
                        >
                          {entry.statusLabel}
                        </span>
                      </div>

                      {/* Botones gigantes de acción */}
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <button
                          onClick={() =>
                            mutateStore(
                              { action: 'resolve_batch', batchId: entry.batch.id, resolution: 'sold' },
                              '✅ Marcado como vendido / agotado'
                            )
                          }
                          className="py-2.5 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95"
                        >
                          <CheckCircle2 size={15} />
                          Se acabó / Vendido
                        </button>
                        <button
                          onClick={() =>
                            mutateStore(
                              { action: 'resolve_batch', batchId: entry.batch.id, resolution: 'retired' },
                              '🚫 Marcado como retirado de sala'
                            )
                          }
                          className="py-2.5 px-3 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-200 font-bold text-xs flex items-center justify-center gap-1.5 active:scale-95"
                        >
                          <XCircle size={15} />
                          Ya lo retiré
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ============================================================
            TAB 2: ZONAS Y NIVELES (CROQUIS -> VITRINA -> NIVEL -> ÍTEMS)
           ============================================================ */}
        {activeTab === 'zonas' && !selectedZone && storeData && (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-black text-white">
                  {zonasView === 'croquis' ? 'Croquis de tu Tienda' : 'Zonas de tu Tienda'}
                </h2>
                <p className="text-xs text-zinc-400">
                  Elige una vitrina o góndola para revisar niveles y fechas
                </p>
              </div>
              <button
                onClick={() =>
                  setZoneModal({ name: '', emoji: '📦', locationNote: '', defaultRuleId: 'before_fv_5' })
                }
                className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 text-xs font-bold text-white flex items-center gap-1 shrink-0"
              >
                <Plus size={14} /> Zona
              </button>
            </div>

            {/* Selector Croquis / Lista */}
            <div className="grid grid-cols-2 gap-1.5 bg-zinc-900 p-1 rounded-xl border border-zinc-800">
              <button
                type="button"
                onClick={() => setZonasView('croquis')}
                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  zonasView === 'croquis'
                    ? 'bg-lime-400 text-zinc-950 shadow'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <MapIcon size={14} />
                Croquis
              </button>
              <button
                type="button"
                onClick={() => setZonasView('lista')}
                className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  zonasView === 'lista'
                    ? 'bg-lime-400 text-zinc-950 shadow'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <LayoutGrid size={14} />
                Lista ({storeData.zones.length})
              </button>
            </div>

            {zonasView === 'croquis' ? (
              <StoreCroquis
                zones={storeData.zones}
                levels={storeData.levels}
                zoneStats={computed.zoneStats}
                onSelectZone={(zoneId) => setSelectedZoneId(zoneId)}
              />
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {storeData.zones
                  .slice()
                  .sort((a, b) => a.order - b.order)
                  .map((zone) => {
                    const st = computed.zoneStats[zone.id] || { red: 0, yellow: 0, total: 0 };
                    const levelCount = storeData.levels.filter((l) => l.zoneId === zone.id).length;

                    return (
                      <button
                        key={zone.id}
                        onClick={() => setSelectedZoneId(zone.id)}
                        className={`p-3.5 rounded-2xl border text-left transition-all active:scale-[0.98] flex flex-col justify-between min-h-[112px] ${
                          st.red > 0
                            ? 'bg-red-950/30 border-red-500/60'
                            : st.yellow > 0
                            ? 'bg-amber-950/20 border-amber-500/50'
                            : 'bg-zinc-900 border-zinc-800 hover:border-zinc-700'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 w-full">
                          <span className="text-2xl leading-none">{zone.emoji}</span>
                          <div className="flex gap-1">
                            {st.red > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[11px] font-black">
                                {st.red} 🔴
                              </span>
                            )}
                            {st.yellow > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-black text-[11px] font-black">
                                {st.yellow} 🟡
                              </span>
                            )}
                            {st.red === 0 && st.yellow === 0 && st.total > 0 && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[11px] font-bold">
                                {st.total} OK
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-2">
                          <h3 className="text-sm font-black text-white leading-snug">{zone.name}</h3>
                          <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-1">
                            {levelCount} {levelCount === 1 ? 'nivel' : 'niveles'} · {zone.locationNote || MASS_RULES[zone.defaultRuleId].shortLabel}
                          </p>
                        </div>
                      </button>
                    );
                  })}
              </div>
            )}
          </div>
        )}

        {/* VISTA DETALLADA DE UNA ZONA: SUS NIVELES APILADOS DE ARRIBA A ABAJO */}
        {activeTab === 'zonas' && selectedZone && storeData && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => setSelectedZoneId(null)}
                className="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-200 text-xs font-bold flex items-center gap-1.5 hover:bg-zinc-800"
              >
                <ArrowLeft size={15} />
                Todas las Zonas
              </button>

              <button
                onClick={() =>
                  setLevelModal({
                    mode: 'add',
                    zoneId: selectedZone.id,
                    name: `Nivel ${selectedZoneLevels.length + 1}`,
                    defaultRuleId: selectedZone.defaultRuleId,
                  })
                }
                className="px-3 py-2 rounded-xl bg-zinc-800 border border-zinc-700 text-white text-xs font-bold flex items-center gap-1"
              >
                <Plus size={14} /> Agregar Nivel
              </button>
            </div>

            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex items-center gap-3">
              <span className="text-3xl">{selectedZone.emoji}</span>
              <div>
                <h2 className="text-lg font-black text-white">{selectedZone.name}</h2>
                <p className="text-xs text-zinc-400">{selectedZone.locationNote}</p>
              </div>
            </div>

            {/* Niveles apilados (Nivel 1 Arriba -> Abajo) */}
            <div className="space-y-3">
              {selectedZoneLevels.map((level) => {
                const lst = computed.levelStats[level.id] || { red: 0, yellow: 0, total: 0 };
                const levelItems = storeData.items
                  .filter((i) => i.levelId === level.id)
                  .sort((a, b) => a.order - b.order);

                return (
                  <div
                    key={level.id}
                    className={`rounded-2xl border overflow-hidden ${
                      lst.red > 0
                        ? 'border-red-500/60 bg-zinc-900'
                        : lst.yellow > 0
                        ? 'border-amber-500/50 bg-zinc-900'
                        : 'border-zinc-800 bg-zinc-900'
                    }`}
                  >
                    {/* Cabecera del Nivel */}
                    <div className="px-3.5 py-2.5 bg-zinc-950/80 border-b border-zinc-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Layers size={15} className="text-lime-400 shrink-0" />
                        <span className="text-sm font-black text-white truncate">{level.name}</span>
                        {lst.red > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-red-500 text-white text-[10px] font-black">
                            {lst.red} URGENTE
                          </span>
                        )}
                        {lst.yellow > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500 text-black text-[10px] font-black">
                            {lst.yellow} PRÓX
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() =>
                            setLevelModal({
                              mode: 'edit',
                              zoneId: selectedZone.id,
                              levelId: level.id,
                              name: level.name,
                              defaultRuleId: level.defaultRuleId,
                            })
                          }
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
                          title="Editar nivel"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() =>
                            setItemModal({
                              mode: 'add',
                              zoneId: selectedZone.id,
                              levelId: level.id,
                              name: '',
                              ruleId: level.defaultRuleId,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold flex items-center gap-1 border border-zinc-700"
                        >
                          <Plus size={13} /> Ítem
                        </button>
                      </div>
                    </div>

                    {/* Ítems dentro del Nivel */}
                    <div className="divide-y divide-zinc-800/80">
                      {levelItems.length === 0 ? (
                        <div className="p-4 text-center text-xs text-zinc-500">
                          Sin ítems en este nivel. Toca <strong className="text-zinc-300">+ Ítem</strong> para agregar uno.
                        </div>
                      ) : (
                        levelItems.map((item) => {
                          const itemBatches = storeData.batches
                            .filter((b) => b.itemId === item.id)
                            .sort((a, b) => a.retireDateStr.localeCompare(b.retireDateStr));
                          const rule = MASS_RULES[item.ruleId];

                          return (
                            <div key={item.id} className="p-3 flex flex-col gap-2">
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <h4 className="text-sm font-bold text-white leading-snug">{item.name}</h4>
                                    <button
                                      onClick={() =>
                                        setItemModal({
                                          mode: 'edit',
                                          zoneId: item.zoneId,
                                          levelId: item.levelId,
                                          itemId: item.id,
                                          name: item.name,
                                          ruleId: item.ruleId,
                                        })
                                      }
                                      className="p-1 text-zinc-500 hover:text-zinc-200"
                                      title="Editar o mover ítem"
                                    >
                                      <Edit3 size={13} />
                                    </button>
                                  </div>
                                  <span
                                    className={`inline-block mt-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded border ${rule.badgeColor}`}
                                  >
                                    {rule.shortLabel}
                                  </span>
                                </div>

                                <button
                                  onClick={() => setDateModalItem(item)}
                                  className="px-3.5 py-2.5 rounded-xl bg-lime-400 hover:bg-lime-300 active:scale-95 text-black font-black text-xs flex items-center gap-1.5 shrink-0 shadow"
                                >
                                  <Plus size={15} strokeWidth={3} />
                                  Fecha
                                </button>
                              </div>

                              {/* Pastillitas de fechas activas (lotes) */}
                              {itemBatches.length > 0 && (
                                <div className="flex flex-wrap gap-1.5 pt-0.5">
                                  {itemBatches.map((batch) => {
                                    const st = getBatchStatus(
                                      batch.retireDateStr,
                                      storeData.settings.warnDaysBeforeRetire,
                                      todayLima
                                    );
                                    const isRed = st.urgency === 'expired' || st.urgency === 'retire_today';
                                    const isYellow = st.urgency === 'warning';

                                    return (
                                      <button
                                        key={batch.id}
                                        onClick={() =>
                                          setBatchActionTarget({
                                            batch,
                                            item,
                                            zone: selectedZone,
                                            level,
                                          })
                                        }
                                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 active:scale-95 ${
                                          isRed
                                            ? 'bg-red-500/25 text-red-200 border-red-400'
                                            : isYellow
                                            ? 'bg-amber-500/20 text-amber-200 border-amber-400/70'
                                            : 'bg-emerald-500/15 text-emerald-200 border-emerald-500/40'
                                        }`}
                                      >
                                        <span>
                                          {rule.isReceiptBased ? 'Rec:' : 'FV:'} {formatYmdShort(batch.dateStr)}
                                        </span>
                                        <span className="opacity-70">·</span>
                                        <span>{st.statusLabel}</span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ============================================================
            TAB 3: REGLAS OFICIALES, WHATSAPP Y CONFIGURACIÓN
           ============================================================ */}
        {activeTab === 'reglas' && storeData && (
          <div className="space-y-5">
            {/* Días de alerta amarilla */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Settings size={18} className="text-lime-400" />
                <h2 className="text-base font-black text-white">Anticipación de Alerta (Amarillo)</h2>
              </div>
              <p className="text-xs text-zinc-400">
                ¿Cuántos días antes de la fecha de retiro quieres que aparezca en amarillo y en el reporte?
              </p>
              <div className="grid grid-cols-4 gap-2">
                {[1, 2, 3, 5].map((days) => (
                  <button
                    key={days}
                    onClick={() =>
                      mutateStore(
                        { action: 'update_settings', warnDaysBeforeRetire: days },
                        `Alerta anticipada cambiada a ${days} días`
                      )
                    }
                    className={`py-2.5 rounded-xl font-bold text-sm border ${
                      storeData.settings.warnDaysBeforeRetire === days
                        ? 'bg-lime-400 text-black border-lime-300'
                        : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                    }`}
                  >
                    {days} {days === 1 ? 'día' : 'días'}
                  </button>
                ))}
              </div>
            </div>

            {/* Notificaciones WhatsApp Automáticas GRATIS */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Bell size={18} className="text-emerald-400" />
                  <h2 className="text-base font-black text-white">Avisos Automáticos a WhatsApp</h2>
                </div>
                <span
                  className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                    whatsappConfigured
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  }`}
                >
                  {whatsappConfigured ? 'CallMeBot Activo' : 'Falta CallMeBot'}
                </span>
              </div>

              <p className="text-xs text-zinc-400 leading-relaxed">
                Para recibir el resumen diario en tu WhatsApp <strong className="text-white">100% gratis</strong> sin pagar Vercel Pro:
              </p>

              <ol className="text-xs text-zinc-300 space-y-2 list-decimal pl-4">
                <li>
                  Agrega <strong className="text-white">+34 644 71 98 18</strong> en WhatsApp y envíale:{' '}
                  <code className="bg-black px-1.5 py-0.5 rounded text-emerald-300">
                    I allow callmebot to send me messages
                  </code>
                  . Te dará tu <strong className="text-white">APIKEY</strong>.
                </li>
                <li>
                  Agrega <code className="bg-black px-1 rounded">CALLMEBOT_PHONE</code>,{' '}
                  <code className="bg-black px-1 rounded">CALLMEBOT_APIKEY</code> y{' '}
                  <code className="bg-black px-1 rounded">CRON_SECRET</code> en Vercel / <code className="bg-black px-1 rounded">.env.local</code>.
                </li>
                <li>
                  Crea una cuenta gratis en <strong className="text-white">cron-job.org</strong> y programa esta URL todos los días a las <strong className="text-white">07:00 AM</strong> (Lima):
                </li>
              </ol>

              <div className="flex items-center gap-2 bg-black border border-zinc-800 rounded-xl p-2.5">
                <code className="text-[11px] text-lime-300 truncate flex-1">{cronEndpointPreview}</code>
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(cronEndpointPreview);
                    showToast('URL copiada');
                  }}
                  className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white shrink-0"
                  title="Copiar URL"
                >
                  <Copy size={14} />
                </button>
              </div>

              <button
                onClick={handleTriggerWhatsapp}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2"
              >
                <MessageCircle size={16} />
                Probar / Ver Reporte de WhatsApp Ahora
              </button>
            </div>

            {/* Tabla oficial Tiempo de Vida Útil */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <ClipboardList size={18} className="text-amber-400" />
                <h2 className="text-base font-black text-white">Hoja Tiempo de Vida Útil (Mass)</h2>
              </div>
              <div className="space-y-2">
                {MASS_RULES_LIST.map((r) => (
                  <div key={r.id} className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${r.badgeColor}`}>
                        {r.label}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300">{r.description}</p>
                  </div>
                ))}
                <p className="text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/30 rounded-xl p-2.5">
                  <strong>Importante:</strong> Para productos que declaran solo Mes/Año como fecha de vencimiento, la app usa automáticamente el último día de ese mes.
                </p>
              </div>
            </div>

            {/* Historial reciente */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <History size={18} className="text-sky-400" />
                <h2 className="text-base font-black text-white">Últimos Movimientos</h2>
              </div>
              {storeData.logs.length === 0 ? (
                <p className="text-xs text-zinc-500">Aún no hay retiros ni ventas cerradas.</p>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {storeData.logs.slice(0, 20).map((log) => (
                    <div
                      key={log.id}
                      className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{log.itemName}</p>
                        <p className="text-[11px] text-zinc-400 truncate">
                          {log.zoneName} · {log.levelName} · FV {formatYmdNumeric(log.dateStr)}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold text-[10px] shrink-0 ${
                          log.action === 'retired'
                            ? 'bg-red-500/20 text-red-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                        }`}
                      >
                        {log.action === 'retired' ? 'Retirado' : 'Vendido'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ============================================================
          NAVEGACIÓN INFERIOR FIJA (PULGARES)
         ============================================================ */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-zinc-950/95 backdrop-blur-md border-t border-zinc-800">
        <div className="max-w-2xl mx-auto grid grid-cols-3">
          <button
            onClick={() => setActiveTab('hoy')}
            className={`py-3 flex flex-col items-center justify-center gap-1 relative ${
              activeTab === 'hoy' ? 'text-lime-400 font-black' : 'text-zinc-400 font-medium'
            }`}
          >
            <div className="relative">
              <Home size={21} />
              {computed.urgentBatches.length > 0 && (
                <span className="absolute -top-1.5 -right-2.5 bg-red-500 text-white text-[10px] font-black px-1.5 rounded-full">
                  {computed.urgentBatches.length}
                </span>
              )}
            </div>
            <span className="text-[11px]">Hoy</span>
          </button>

          <button
            onClick={() => setActiveTab('zonas')}
            className={`py-3 flex flex-col items-center justify-center gap-1 ${
              activeTab === 'zonas' ? 'text-lime-400 font-black' : 'text-zinc-400 font-medium'
            }`}
          >
            <MapIcon size={21} />
            <span className="text-[11px]">Croquis / Zonas</span>
          </button>

          <button
            onClick={() => setActiveTab('reglas')}
            className={`py-3 flex flex-col items-center justify-center gap-1 ${
              activeTab === 'reglas' ? 'text-lime-400 font-black' : 'text-zinc-400 font-medium'
            }`}
          >
            <AlertTriangle size={21} />
            <span className="text-[11px]">Reglas / WA</span>
          </button>
        </div>
      </nav>

      {/* ============================================================
          MODALES
         ============================================================ */}
      {dateModalItem && storeData && (
        <DateTouchModal
          item={dateModalItem}
          zone={storeData.zones.find((z) => z.id === dateModalItem.zoneId)}
          level={storeData.levels.find((l) => l.id === dateModalItem.levelId)}
          todayLima={todayLima}
          warnDays={storeData.settings.warnDaysBeforeRetire}
          onClose={() => setDateModalItem(null)}
          onSave={async (payload) => {
            await mutateStore({ action: 'add_batch', ...payload }, '📅 Fecha guardada');
          }}
        />
      )}

      {/* Modal acción rápida al tocar una pastillita de fecha */}
      {batchActionTarget && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm bg-zinc-900 border border-zinc-700 rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs text-zinc-400">
                  {batchActionTarget.zone?.emoji} {batchActionTarget.zone?.name} · {batchActionTarget.level?.name}
                </p>
                <h3 className="text-base font-black text-white mt-0.5">{batchActionTarget.item.name}</h3>
                <p className="text-xs text-zinc-300 mt-1">
                  Fecha empaque: <strong>{formatYmdNumeric(batchActionTarget.batch.dateStr)}</strong> · Retirar:{' '}
                  <strong>{formatYmdNumeric(batchActionTarget.batch.retireDateStr)}</strong>
                </p>
              </div>
              <button
                onClick={() => setBatchActionTarget(null)}
                className="p-1.5 rounded-lg bg-zinc-800 text-zinc-400"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2">
              <button
                onClick={async () => {
                  const id = batchActionTarget.batch.id;
                  setBatchActionTarget(null);
                  await mutateStore({ action: 'resolve_batch', batchId: id, resolution: 'sold' }, '✅ Marcado como agotado');
                }}
                className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={18} />
                Ya se vendió todo este lote
              </button>
              <button
                onClick={async () => {
                  const id = batchActionTarget.batch.id;
                  setBatchActionTarget(null);
                  await mutateStore({ action: 'resolve_batch', batchId: id, resolution: 'retired' }, '🚫 Retirado de sala');
                }}
                className="w-full py-3.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                <XCircle size={18} />
                Retirado de sala de ventas
              </button>
              <button
                onClick={async () => {
                  const id = batchActionTarget.batch.id;
                  setBatchActionTarget(null);
                  await mutateStore({ action: 'delete_batch', batchId: id }, '🗑️ Fecha eliminada');
                }}
                className="w-full py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold text-xs flex items-center justify-center gap-1.5"
              >
                <Trash2 size={14} />
                Borrar por error (sin historial)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Agregar / Editar Ítem */}
      {itemModal && storeData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (itemModal.mode === 'add') {
                const ok = await mutateStore(
                  {
                    action: 'add_item',
                    zoneId: itemModal.zoneId,
                    levelId: itemModal.levelId,
                    name: itemModal.name,
                    ruleId: itemModal.ruleId,
                  },
                  '✅ Ítem agregado'
                );
                if (ok) setItemModal(null);
              } else {
                const ok = await mutateStore(
                  {
                    action: 'update_item',
                    itemId: itemModal.itemId,
                    name: itemModal.name,
                    ruleId: itemModal.ruleId,
                    levelId: itemModal.levelId,
                  },
                  '✅ Ítem actualizado'
                );
                if (ok) setItemModal(null);
              }
            }}
            className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">
                {itemModal.mode === 'add' ? 'Agregar Ítem al Nivel' : 'Editar Ítem'}
              </h3>
              <button type="button" onClick={() => setItemModal(null)} className="text-zinc-400">
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-400 block mb-1">Nombre corto del producto / grupo:</label>
              <input
                type="text"
                required
                autoFocus
                value={itemModal.name}
                onChange={(e) => setItemModal({ ...itemModal, name: e.target.value })}
                placeholder="Ej: Queso Paria, Yogurt Griego, Salchicha..."
                className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-white outline-none focus:border-lime-400"
              />
            </div>

            {itemModal.mode === 'edit' && (
              <div>
                <label className="text-xs font-bold text-zinc-400 block mb-1">Nivel / Repisa:</label>
                <select
                  value={itemModal.levelId}
                  onChange={(e) => setItemModal({ ...itemModal, levelId: e.target.value })}
                  className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-white"
                >
                  {storeData.levels
                    .filter((l) => l.zoneId === itemModal.zoneId)
                    .sort((a, b) => a.order - b.order)
                    .map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div>
              <label className="text-xs font-bold text-zinc-400 block mb-1.5">Regla de Tiempo de Vida Útil:</label>
              <div className="grid grid-cols-2 gap-1.5">
                {MASS_RULES_LIST.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setItemModal({ ...itemModal, ruleId: r.id })}
                    className={`p-2 rounded-xl text-left text-xs font-bold border ${
                      itemModal.ruleId === r.id
                        ? 'bg-lime-400 text-black border-lime-300'
                        : 'bg-zinc-950 text-zinc-300 border-zinc-800'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              {itemModal.mode === 'edit' && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm('¿Eliminar este ítem y sus fechas activas?')) return;
                    const ok = await mutateStore({ action: 'delete_item', itemId: itemModal.itemId }, 'Ítem eliminado');
                    if (ok) setItemModal(null);
                  }}
                  className="px-3 py-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-xs font-bold"
                >
                  <Trash2 size={15} />
                </button>
              )}
              <button
                type="submit"
                className="flex-1 py-3 rounded-xl bg-lime-400 text-black font-black text-sm"
              >
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Agregar / Editar Nivel */}
      {levelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await mutateStore(
                levelModal.mode === 'add'
                  ? {
                      action: 'add_level',
                      zoneId: levelModal.zoneId,
                      name: levelModal.name,
                      defaultRuleId: levelModal.defaultRuleId,
                    }
                  : {
                      action: 'update_level',
                      levelId: levelModal.levelId,
                      name: levelModal.name,
                      defaultRuleId: levelModal.defaultRuleId,
                    },
                'Nivel guardado'
              );
              if (ok) setLevelModal(null);
            }}
            className="w-full max-w-sm bg-zinc-900 border border-zinc-700 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">
                {levelModal.mode === 'add' ? 'Nuevo Nivel / Bandeja' : 'Editar Nivel'}
              </h3>
              <button type="button" onClick={() => setLevelModal(null)} className="text-zinc-400">
                <X size={18} />
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-400 block mb-1">Nombre del Nivel:</label>
              <input
                type="text"
                required
                value={levelModal.name}
                onChange={(e) => setLevelModal({ ...levelModal, name: e.target.value })}
                className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-white"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-400 block mb-1.5">Regla por defecto del nivel:</label>
              <select
                value={levelModal.defaultRuleId}
                onChange={(e) => setLevelModal({ ...levelModal, defaultRuleId: e.target.value as RuleId })}
                className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-white"
              >
                {MASS_RULES_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex gap-2">
              {levelModal.mode === 'edit' && (
                <button
                  type="button"
                  onClick={async () => {
                    if (!confirm('¿Eliminar este nivel y sus ítems?')) return;
                    const ok = await mutateStore({ action: 'delete_level', levelId: levelModal.levelId }, 'Nivel eliminado');
                    if (ok) setLevelModal(null);
                  }}
                  className="px-3 py-3 rounded-xl bg-red-950/60 border border-red-500/40 text-red-300 text-xs font-bold"
                >
                  <Trash2 size={15} />
                </button>
              )}
              <button type="submit" className="flex-1 py-3 rounded-xl bg-lime-400 text-black font-black text-sm">
                Guardar Nivel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal Agregar Zona */}
      {zoneModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await mutateStore({ action: 'add_zone', ...zoneModal }, '✅ Zona creada');
              if (ok) setZoneModal(null);
            }}
            className="w-full max-w-sm bg-zinc-900 border border-zinc-700 rounded-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white">Nueva Zona / Pasillo</h3>
              <button type="button" onClick={() => setZoneModal(null)} className="text-zinc-400">
                <X size={18} />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <label className="text-xs font-bold text-zinc-400 block mb-1">Emoji:</label>
                <input
                  type="text"
                  value={zoneModal.emoji}
                  onChange={(e) => setZoneModal({ ...zoneModal, emoji: e.target.value })}
                  className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-center text-base"
                />
              </div>
              <div className="col-span-3">
                <label className="text-xs font-bold text-zinc-400 block mb-1">Nombre de Zona:</label>
                <input
                  type="text"
                  required
                  value={zoneModal.name}
                  onChange={(e) => setZoneModal({ ...zoneModal, name: e.target.value })}
                  placeholder="Ej: Congelados, Limpieza..."
                  className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-400 block mb-1">Ubicación (opcional):</label>
              <input
                type="text"
                value={zoneModal.locationNote}
                onChange={(e) => setZoneModal({ ...zoneModal, locationNote: e.target.value })}
                placeholder="Ej: Pasillo central"
                className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-white"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-zinc-400 block mb-1">Regla por defecto:</label>
              <select
                value={zoneModal.defaultRuleId}
                onChange={(e) => setZoneModal({ ...zoneModal, defaultRuleId: e.target.value as RuleId })}
                className="w-full bg-black border border-zinc-700 rounded-xl px-3 py-2.5 text-sm text-white"
              >
                {MASS_RULES_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="w-full py-3 rounded-xl bg-lime-400 text-black font-black text-sm">
              Crear Zona
            </button>
          </form>
        </div>
      )}

      {/* Modal Preview / Envío Manual de WhatsApp */}
      {whatsappModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-md bg-zinc-900 border border-zinc-700 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <MessageCircle className="text-emerald-400" size={18} />
                Reporte Diario WhatsApp
              </h3>
              <button onClick={() => setWhatsappModal(null)} className="text-zinc-400">
                <X size={18} />
              </button>
            </div>

            <div
              className={`p-2.5 rounded-xl text-xs font-semibold border ${
                whatsappModal.sentAuto
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-amber-500/15 text-amber-200 border-amber-500/40'
              }`}
            >
              {whatsappModal.sentAuto
                ? '✅ Enviado automáticamente a tu WhatsApp vía CallMeBot.'
                : `ℹ️ Envío automático pendiente (${whatsappModal.note}). Puedes enviarlo directo con el botón verde de abajo:`}
            </div>

            <pre className="bg-black border border-zinc-800 rounded-xl p-3 text-xs text-zinc-200 whitespace-pre-wrap max-h-60 overflow-y-auto font-sans">
              {whatsappModal.text}
            </pre>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  navigator.clipboard.writeText(whatsappModal.text);
                  showToast('Mensaje copiado');
                }}
                className="py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <Copy size={15} />
                Copiar Texto
              </button>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(whatsappModal.text)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5"
              >
                <ExternalLink size={15} />
                Abrir WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
