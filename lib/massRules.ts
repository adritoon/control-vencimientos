import { RuleId, ShelfRuleMeta } from './types';

export const MASS_RULES: Record<RuleId, ShelfRuleMeta> = {
  end_of_day: {
    id: 'end_of_day',
    shortLabel: 'Fin del día',
    label: 'Al final del día',
    description: 'Pollo importado para el día (retirar al cierre de exhibición)',
    badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    isEndOfDay: true,
  },
  before_fv_1: {
    id: 'before_fv_1',
    shortLabel: '-1 día FV',
    label: '1 día antes de FV',
    description: 'Pollo termoformado, milanesa, lunchs, tamales, tortas, panes CF, petipan y kekes Suli',
    badgeColor: 'bg-red-500/20 text-red-300 border-red-500/40',
  },
  before_fv_2: {
    id: 'before_fv_2',
    shortLabel: '-2 días FV',
    label: '2 días antes de FV',
    description: 'Pizzas refrigeradas del CF',
    badgeColor: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
  },
  before_fv_3: {
    id: 'before_fv_3',
    shortLabel: '-3 días FV',
    label: '3 días antes de FV',
    description: 'Fiambres, embutidos, lácteos, salsas refrig., huevos, panadería general, snacks Frito Lay y Chipy',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  before_fv_5: {
    id: 'before_fv_5',
    shortLabel: '-5 días FV',
    label: '5 días antes de FV',
    description: 'Abarrotes, galletas, bebidas, gaseosas, aguas, frugos, conservas, congelados, cigarros y demás',
    badgeColor: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  },
  before_fv_30: {
    id: 'before_fv_30',
    shortLabel: '-1 mes FV',
    label: '1 mes (30 días) antes de FV',
    description: 'Pilas',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
  },
  after_receipt_9: {
    id: 'after_receipt_9',
    shortLabel: '+9 días recep.',
    label: '9 días después de recepción',
    description: 'Carne de vacuno termoformada (se cuenta desde fecha de recepción)',
    badgeColor: 'bg-pink-500/20 text-pink-300 border-pink-500/40',
    isReceiptBased: true,
  },
};

export const MASS_RULES_LIST: ShelfRuleMeta[] = Object.values(MASS_RULES);

/**
 * Devuelve la fecha actual en Lima (America/Lima) en formato YYYY-MM-DD
 */
export function getTodayLimaStr(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Lima',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function parseYmdToUtcMs(ymd: string): number {
  const [y, m, d] = ymd.split('-').map(Number);
  return Date.UTC(y, (m || 1) - 1, d || 1);
}

export function addDaysYmd(ymd: string, deltaDays: number): string {
  const ms = parseYmdToUtcMs(ymd) + deltaDays * 86400000;
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getLastDayOfMonth(year: number, month1to12: number): number {
  return new Date(Date.UTC(year, month1to12, 0)).getUTCDate();
}

export function formatYmdShort(ymd: string): string {
  const parts = ymd.split('-');
  if (parts.length !== 3) return ymd;
  const [, m, d] = parts;
  const months = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const mIdx = Math.max(0, Math.min(11, Number(m) - 1));
  return `${d} ${months[mIdx]}`;
}

export function formatYmdNumeric(ymd: string): string {
  const parts = ymd.split('-');
  if (parts.length !== 3) return ymd;
  return `${parts[2]}/${parts[1]}/${parts[0].slice(2)}`;
}

/**
 * Calcula la fecha exacta de retiro según la regla oficial de Mass.
 */
export function calculateRetireDate(inputDateStr: string, ruleId: RuleId): string {
  switch (ruleId) {
    case 'end_of_day':
      return inputDateStr;
    case 'before_fv_1':
      return addDaysYmd(inputDateStr, -1);
    case 'before_fv_2':
      return addDaysYmd(inputDateStr, -2);
    case 'before_fv_3':
      return addDaysYmd(inputDateStr, -3);
    case 'before_fv_5':
      return addDaysYmd(inputDateStr, -5);
    case 'before_fv_30':
      return addDaysYmd(inputDateStr, -30);
    case 'after_receipt_9':
      return addDaysYmd(inputDateStr, 9);
    default:
      return addDaysYmd(inputDateStr, -3);
  }
}

export type BatchUrgency = 'expired' | 'retire_today' | 'warning' | 'ok';

export function getBatchStatus(
  retireDateStr: string,
  warnDays: number = 3,
  todayStr: string = getTodayLimaStr()
): { urgency: BatchUrgency; daysUntilRetire: number; statusLabel: string } {
  const diffDays = Math.round((parseYmdToUtcMs(retireDateStr) - parseYmdToUtcMs(todayStr)) / 86400000);

  if (diffDays < 0) {
    const overdue = Math.abs(diffDays);
    return {
      urgency: 'expired',
      daysUntilRetire: diffDays,
      statusLabel: overdue === 1 ? 'ATRASADO 1 día' : `ATRASADO ${overdue} días`,
    };
  }
  if (diffDays === 0) {
    return {
      urgency: 'retire_today',
      daysUntilRetire: 0,
      statusLabel: 'RETIRAR HOY',
    };
  }
  if (diffDays <= warnDays) {
    return {
      urgency: 'warning',
      daysUntilRetire: diffDays,
      statusLabel: diffDays === 1 ? 'Retirar MAÑANA' : `Retirar en ${diffDays} días`,
    };
  }
  return {
    urgency: 'ok',
    daysUntilRetire: diffDays,
    statusLabel: `Faltan ${diffDays}d`,
  };
}
