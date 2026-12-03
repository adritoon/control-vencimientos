import { NextResponse } from 'next/server';
import { readStoreData, writeStoreData } from '@/lib/storage';
import { isAuthorizedRequest } from '@/lib/auth';
import { formatYmdNumeric, getBatchStatus, getTodayLimaStr, MASS_RULES } from '@/lib/massRules';
import { StoreData } from '@/lib/types';

export const dynamic = 'force-dynamic';

interface AlertEntry {
  zoneOrder: number;
  zoneEmoji: string;
  zoneName: string;
  levelOrder: number;
  levelName: string;
  itemName: string;
  dateStr: string;
  retireDateStr: string;
  daysUntilRetire: number;
  urgency: 'expired' | 'retire_today' | 'warning' | 'ok';
  statusLabel: string;
  ruleShort: string;
  isReceiptBased?: boolean;
}

function buildAlertsSummary(data: StoreData) {
  const todayLima = getTodayLimaStr();
  const warnDays = data.settings?.warnDaysBeforeRetire ?? 3;

  const entries: AlertEntry[] = [];

  for (const batch of data.batches) {
    const item = data.items.find((i) => i.id === batch.itemId);
    if (!item) continue;
    const zone = data.zones.find((z) => z.id === item.zoneId);
    const level = data.levels.find((l) => l.id === item.levelId);
    const rule = MASS_RULES[item.ruleId];
    const st = getBatchStatus(batch.retireDateStr, warnDays, todayLima);

    if (st.urgency === 'ok') continue;

    entries.push({
      zoneOrder: zone?.order ?? 99,
      zoneEmoji: zone?.emoji ?? '📦',
      zoneName: zone?.name ?? 'Zona',
      levelOrder: level?.order ?? 99,
      levelName: level?.name ?? 'Nivel',
      itemName: item.name,
      dateStr: batch.dateStr,
      retireDateStr: batch.retireDateStr,
      daysUntilRetire: st.daysUntilRetire,
      urgency: st.urgency,
      statusLabel: st.statusLabel,
      ruleShort: rule?.shortLabel || '',
      isReceiptBased: rule?.isReceiptBased,
    });
  }

  entries.sort((a, b) => {
    if (a.daysUntilRetire !== b.daysUntilRetire) return a.daysUntilRetire - b.daysUntilRetire;
    if (a.zoneOrder !== b.zoneOrder) return a.zoneOrder - b.zoneOrder;
    return a.levelOrder - b.levelOrder;
  });

  const urgent = entries.filter((e) => e.urgency === 'expired' || e.urgency === 'retire_today');
  const upcoming = entries.filter((e) => e.urgency === 'warning');

  const lines: string[] = [];
  lines.push(`🔔 *CONTROL VENCIMIENTOS (${formatYmdNumeric(todayLima)})*`);

  if (entries.length === 0) {
    lines.push('');
    lines.push('✅ No hay productos por retirar hoy ni en los próximos días.');
  } else {
    if (urgent.length > 0) {
      lines.push('');
      lines.push(`🔴 *RETIRAR HOY / ATRASADO (${urgent.length}):*`);
      for (const e of urgent) {
        const dateTag = e.isReceiptBased ? `Recep: ${formatYmdNumeric(e.dateStr)}` : `FV: ${formatYmdNumeric(e.dateStr)}`;
        lines.push(`• ${e.zoneEmoji} *${e.zoneName} → ${e.levelName}*`);
        lines.push(`  ${e.itemName} (${dateTag} · ${e.statusLabel})`);
      }
    }

    if (upcoming.length > 0) {
      lines.push('');
      lines.push(`🟡 *PRÓXIMOS ${warnDays} DÍAS (${upcoming.length}):*`);
      for (const e of upcoming) {
        lines.push(`• ${e.zoneEmoji} *${e.zoneName} → ${e.levelName}*`);
        lines.push(`  ${e.itemName} (Retirar: ${formatYmdNumeric(e.retireDateStr)} · ${e.statusLabel})`);
      }
    }
  }

  return {
    todayLima,
    urgentCount: urgent.length,
    upcomingCount: upcoming.length,
    totalAlerts: entries.length,
    messageText: lines.join('\n'),
  };
}

async function sendViaCallMeBot(text: string): Promise<{ sent: boolean; reason?: string }> {
  const phone = (process.env.CALLMEBOT_PHONE || '').trim().replace(/\D/g, '');
  const apikey = (process.env.CALLMEBOT_APIKEY || '').trim();

  if (!phone || !apikey) {
    return {
      sent: false,
      reason: 'CALLMEBOT_PHONE o CALLMEBOT_APIKEY no configurados en variables de entorno.',
    };
  }

  const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(apikey)}`;
  const res = await fetch(url, { method: 'GET' });
  const bodyText = await res.text();

  if (!res.ok) {
    return { sent: false, reason: `CallMeBot HTTP ${res.status}: ${bodyText}` };
  }

  return { sent: true };
}

/**
 * GET: Ideal para cron-job.org / Google Apps Script / GitHub Actions.
 * Protegido con ?secret=CRON_SECRET (si CRON_SECRET está definido) o PIN.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const secret = url.searchParams.get('secret') || '';
  const forceEmpty = url.searchParams.get('force') === '1';
  const configuredSecret = (process.env.CRON_SECRET || '').trim();

  const authBySecret = configuredSecret ? secret === configuredSecret : false;
  const authByPin = await isAuthorizedRequest(request);

  if (!authBySecret && !authByPin) {
    return NextResponse.json({ error: 'No autorizado (secret inválido)' }, { status: 401 });
  }

  try {
    const data = await readStoreData();
    const summary = buildAlertsSummary(data);

    if (summary.totalAlerts === 0 && !forceEmpty) {
      return NextResponse.json({
        success: true,
        skipped: true,
        reason: 'No hay alertas urgentes ni próximas para notificar hoy.',
        ...summary,
      });
    }

    const sendRes = await sendViaCallMeBot(summary.messageText);
    if (sendRes.sent) {
      data.settings.lastWhatsappSentAt = new Date().toISOString();
      await writeStoreData(data);
    }

    return NextResponse.json({
      success: true,
      whatsappSent: sendRes.sent,
      whatsappNote: sendRes.reason || 'Enviado correctamente por CallMeBot',
      ...summary,
    });
  } catch (err: any) {
    console.error('Error GET /api/whatsapp/notify:', err);
    return NextResponse.json({ error: err.message || 'Error interno' }, { status: 500 });
  }
}

/**
 * POST: Disparo manual desde el panel de la app web.
 */
export async function POST(request: Request) {
  if (!(await isAuthorizedRequest(request))) {
    return NextResponse.json({ error: 'PIN requerido' }, { status: 401 });
  }

  try {
    const data = await readStoreData();
    const summary = buildAlertsSummary(data);
    const sendRes = await sendViaCallMeBot(summary.messageText);

    if (sendRes.sent) {
      data.settings.lastWhatsappSentAt = new Date().toISOString();
      await writeStoreData(data);
    }

    return NextResponse.json({
      success: true,
      whatsappSent: sendRes.sent,
      whatsappNote: sendRes.reason || 'Enviado a WhatsApp vía CallMeBot',
      ...summary,
    });
  } catch (err: any) {
    console.error('Error POST /api/whatsapp/notify:', err);
    return NextResponse.json({ error: err.message || 'Error interno' }, { status: 500 });
  }
}
