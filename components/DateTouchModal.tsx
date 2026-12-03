'use client';

import React, { useMemo, useState } from 'react';
import { X, Calendar, Check, Sparkles, Clock } from 'lucide-react';
import {
  MASS_RULES,
  addDaysYmd,
  calculateRetireDate,
  formatYmdNumeric,
  getBatchStatus,
  getLastDayOfMonth,
  getTodayLimaStr,
} from '@/lib/massRules';
import { ShelfLevel, StoreZone, TrackItem } from '@/lib/types';

interface DateTouchModalProps {
  item: TrackItem;
  zone?: StoreZone;
  level?: ShelfLevel;
  todayLima: string;
  warnDays: number;
  onClose: () => void;
  onSave: (payload: { itemId: string; dateStr: string; monthYearOnly: boolean; note?: string }) => Promise<void>;
}

const MONTH_NAMES = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];

export function DateTouchModal({
  item,
  zone,
  level,
  todayLima,
  warnDays,
  onClose,
  onSave,
}: DateTouchModalProps) {
  const rule = MASS_RULES[item.ruleId];
  const [todayY, todayM, todayD] = todayLima.split('-').map(Number);

  const [selectedYear, setSelectedYear] = useState<number>(todayY || 2026);
  const [selectedMonth, setSelectedMonth] = useState<number>(todayM || 12);
  const [selectedDay, setSelectedDay] = useState<number>(todayD || 1);
  const [monthYearOnly, setMonthYearOnly] = useState<boolean>(false);
  const [note, setNote] = useState<string>('');
  const [saving, setSaving] = useState<boolean>(false);

  const years = useMemo(() => {
    const base = todayY || 2026;
    return [base, base + 1, base + 2, base + 3];
  }, [todayY]);

  const maxDayInMonth = useMemo(
    () => getLastDayOfMonth(selectedYear, selectedMonth),
    [selectedYear, selectedMonth]
  );

  const effectiveDay = monthYearOnly ? maxDayInMonth : Math.min(selectedDay, maxDayInMonth);

  const selectedDateStr = useMemo(() => {
    const mm = String(selectedMonth).padStart(2, '0');
    const dd = String(effectiveDay).padStart(2, '0');
    return `${selectedYear}-${mm}-${dd}`;
  }, [selectedYear, selectedMonth, effectiveDay]);

  const previewRetireDateStr = useMemo(
    () => calculateRetireDate(selectedDateStr, item.ruleId),
    [selectedDateStr, item.ruleId]
  );

  const previewStatus = useMemo(
    () => getBatchStatus(previewRetireDateStr, warnDays, todayLima),
    [previewRetireDateStr, warnDays, todayLima]
  );

  const handleQuickSaveDate = async (dateStr: string) => {
    setSaving(true);
    try {
      await onSave({ itemId: item.id, dateStr, monthYearOnly: false, note });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleConfirm = async () => {
    setSaving(true);
    try {
      await onSave({
        itemId: item.id,
        dateStr: selectedDateStr,
        monthYearOnly,
        note,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-md bg-zinc-900 border-t sm:border border-zinc-700 rounded-t-2xl sm:rounded-2xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 p-4 border-b border-zinc-800 bg-zinc-950/60">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-zinc-400 mb-1">
              <span>{zone?.emoji} {zone?.name}</span>
              <span>·</span>
              <span className="truncate">{level?.name}</span>
            </div>
            <h3 className="text-lg font-bold text-white leading-tight">{item.name}</h3>
            <span className={`inline-block mt-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${rule.badgeColor}`}>
              Regla: {rule.label}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 shrink-0"
            aria-label="Cerrar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4 overflow-y-auto">
          {/* Atajos de 1 toque según regla */}
          {rule.isReceiptBased && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-pink-300 uppercase tracking-wider">
                Fecha de Recepción (1 toque):
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  disabled={saving}
                  onClick={() => handleQuickSaveDate(todayLima)}
                  className="py-3.5 px-3 rounded-xl bg-pink-600 hover:bg-pink-500 active:scale-[0.98] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg"
                >
                  <Sparkles size={16} />
                  Recibido HOY
                </button>
                <button
                  disabled={saving}
                  onClick={() => handleQuickSaveDate(addDaysYmd(todayLima, -1))}
                  className="py-3.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 active:scale-[0.98] text-zinc-100 font-bold text-sm border border-zinc-700"
                >
                  Recibido AYER
                </button>
              </div>
            </div>
          )}

          {rule.isEndOfDay && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-rose-300 uppercase tracking-wider">
                Pollo del día (1 toque):
              </p>
              <button
                disabled={saving}
                onClick={() => handleQuickSaveDate(todayLima)}
                className="w-full py-4 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 active:scale-[0.98] text-white font-bold text-base flex items-center justify-center gap-2 shadow-lg"
              >
                <Clock size={18} />
                Exhibido HOY (Retirar al cierre)
              </button>
            </div>
          )}

          {/* Selector Año */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                1. Año {rule.isReceiptBased ? '(Recepción)' : '(Vencimiento)'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {years.map((y) => (
                <button
                  key={y}
                  type="button"
                  onClick={() => setSelectedYear(y)}
                  className={`py-2.5 rounded-xl font-bold text-sm border transition-all ${
                    selectedYear === y
                      ? 'bg-lime-400 text-black border-lime-300 shadow-md'
                      : 'bg-zinc-800 text-zinc-300 border-zinc-700 hover:bg-zinc-750'
                  }`}
                >
                  {y}
                </button>
              ))}
            </div>
          </div>

          {/* Selector Mes */}
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block mb-1.5">
              2. Mes
            </span>
            <div className="grid grid-cols-4 gap-2">
              {MONTH_NAMES.map((mName, idx) => {
                const mNum = idx + 1;
                const active = selectedMonth === mNum;
                const isCurrent = selectedYear === todayY && mNum === todayM;
                return (
                  <button
                    key={mName}
                    type="button"
                    onClick={() => setSelectedMonth(mNum)}
                    className={`py-2.5 rounded-xl font-bold text-sm border transition-all relative ${
                      active
                        ? 'bg-lime-400 text-black border-lime-300 shadow-md'
                        : isCurrent
                        ? 'bg-zinc-800 text-lime-300 border-lime-500/40'
                        : 'bg-zinc-800 text-zinc-200 border-zinc-700 hover:bg-zinc-700'
                    }`}
                  >
                    {mName}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selector Día + Opción Solo Mes/Año */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                3. Día
              </span>
              {!rule.isReceiptBased && (
                <button
                  type="button"
                  onClick={() => setMonthYearOnly((prev) => !prev)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all flex items-center gap-1.5 ${
                    monthYearOnly
                      ? 'bg-amber-500 text-black border-amber-400'
                      : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                  }`}
                >
                  <Calendar size={13} />
                  Solo trae Mes/Año (Día {maxDayInMonth})
                </button>
              )}
            </div>

            {!monthYearOnly && (
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: maxDayInMonth }, (_, i) => i + 1).map((dayNum) => {
                  const active = effectiveDay === dayNum;
                  const isToday =
                    selectedYear === todayY && selectedMonth === todayM && dayNum === todayD;
                  return (
                    <button
                      key={dayNum}
                      type="button"
                      onClick={() => setSelectedDay(dayNum)}
                      className={`h-10 rounded-lg font-bold text-sm border transition-all ${
                        active
                          ? 'bg-lime-400 text-black border-lime-300 shadow-sm scale-[1.03]'
                          : isToday
                          ? 'bg-zinc-800 text-lime-300 border-lime-500/40'
                          : 'bg-zinc-800/80 text-zinc-200 border-zinc-700/70 hover:bg-zinc-700'
                      }`}
                    >
                      {dayNum}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Nota rápida opcional (chips sin escribir + input opcional) */}
          <div className="space-y-1.5">
            <span className="text-xs font-bold uppercase tracking-wider text-zinc-400 block">
              Nota rápida (opcional)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {['Adelante', 'Atrás', 'Caja cerrada', 'Pocas unidades'].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setNote((prev) => (prev === chip ? '' : chip))}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium border ${
                    note === chip
                      ? 'bg-zinc-200 text-black border-white'
                      : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Vista Previa del Cálculo */}
          <div className="rounded-xl p-3 bg-zinc-950 border border-zinc-800 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-zinc-400">
                {rule.isReceiptBased ? 'Recepción:' : 'FV en empaque:'}{' '}
                <strong className="text-white">{formatYmdNumeric(selectedDateStr)}</strong>
                {monthYearOnly && <span className="text-amber-400 ml-1">(Fin de mes)</span>}
              </p>
              <p className="text-sm font-bold text-white mt-0.5">
                Retirar de sala:{' '}
                <span
                  className={
                    previewStatus.urgency === 'expired' || previewStatus.urgency === 'retire_today'
                      ? 'text-red-400'
                      : previewStatus.urgency === 'warning'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }
                >
                  {formatYmdNumeric(previewRetireDateStr)}
                </span>
              </p>
            </div>
            <span
              className={`text-xs font-bold px-2.5 py-1 rounded-lg border shrink-0 ${
                previewStatus.urgency === 'expired' || previewStatus.urgency === 'retire_today'
                  ? 'bg-red-500/20 text-red-300 border-red-500/40'
                  : previewStatus.urgency === 'warning'
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
              }`}
            >
              {previewStatus.statusLabel}
            </span>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-950/80 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-3.5 rounded-xl bg-zinc-800 text-zinc-300 font-bold text-sm"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleConfirm}
            className="flex-1 py-3.5 px-4 rounded-xl bg-lime-400 hover:bg-lime-300 active:scale-[0.99] text-black font-black text-base flex items-center justify-center gap-2 shadow-lg disabled:opacity-50"
          >
            <Check size={20} strokeWidth={2.5} />
            {saving ? 'Guardando...' : 'Guardar Fecha'}
          </button>
        </div>
      </div>
    </div>
  );
}
