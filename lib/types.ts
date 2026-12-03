export type RuleId =
  | 'before_fv_1'
  | 'before_fv_2'
  | 'before_fv_3'
  | 'before_fv_5'
  | 'before_fv_30'
  | 'after_receipt_9'
  | 'end_of_day';

export interface ShelfRuleMeta {
  id: RuleId;
  shortLabel: string;
  label: string;
  description: string;
  badgeColor: string;
  isReceiptBased?: boolean;
  isEndOfDay?: boolean;
}

export interface ExpiryBatch {
  id: string;
  itemId: string;
  /** Fecha ingresada: FV (YYYY-MM-DD) o fecha de recepción si es vacuno */
  dateStr: string;
  /** True si el empaque solo indicaba Mes/Año (se calcula último día del mes) */
  monthYearOnly?: boolean;
  /** Fecha calculada en la que se debe retirar de sala (YYYY-MM-DD) */
  retireDateStr: string;
  note?: string;
  createdAt: string;
}

export interface TrackItem {
  id: string;
  zoneId: string;
  levelId: string;
  name: string;
  ruleId: RuleId;
  order: number;
}

export interface ShelfLevel {
  id: string;
  zoneId: string;
  name: string;
  order: number;
  defaultRuleId: RuleId;
}

export interface StoreZone {
  id: string;
  name: string;
  emoji: string;
  locationNote: string;
  defaultRuleId: RuleId;
  order: number;
  color: string;
}

export interface ActionLog {
  id: string;
  itemName: string;
  zoneName: string;
  levelName: string;
  dateStr: string;
  retireDateStr: string;
  action: 'sold' | 'retired';
  timestamp: string;
}

export interface StoreSettings {
  storeName: string;
  warnDaysBeforeRetire: number;
  whatsappPhone?: string;
  lastWhatsappSentAt?: string;
}

export interface StoreData {
  zones: StoreZone[];
  levels: ShelfLevel[];
  items: TrackItem[];
  batches: ExpiryBatch[];
  logs: ActionLog[];
  settings: StoreSettings;
  storageMode?: 'firebase' | 'local';
}
