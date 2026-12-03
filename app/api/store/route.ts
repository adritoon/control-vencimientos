import { NextResponse } from 'next/server';
import { readStoreData, writeStoreData } from '@/lib/storage';
import { isAuthorizedRequest } from '@/lib/auth';
import { calculateRetireDate, getTodayLimaStr } from '@/lib/massRules';
import { INITIAL_SEED_DATA } from '@/lib/seedData';
import { RuleId } from '@/lib/types';

export const dynamic = 'force-dynamic';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function GET(request: Request) {
  if (!(await isAuthorizedRequest(request))) {
    return NextResponse.json({ error: 'PIN requerido' }, { status: 401 });
  }

  try {
    const data = await readStoreData();
    const callmebotConfigured = Boolean(
      (process.env.CALLMEBOT_PHONE || '').trim() && (process.env.CALLMEBOT_APIKEY || '').trim()
    );

    return NextResponse.json({
      success: true,
      todayLima: getTodayLimaStr(),
      whatsappConfigured: callmebotConfigured,
      data,
    });
  } catch (error: any) {
    console.error('Error GET /api/store:', error);
    return NextResponse.json({ error: error.message || 'Error leyendo datos' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await isAuthorizedRequest(request))) {
    return NextResponse.json({ error: 'PIN requerido' }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { action } = body;
    const data = await readStoreData();

    switch (action) {
      case 'add_batch': {
        const { itemId, dateStr, monthYearOnly, note } = body;
        const item = data.items.find((i) => i.id === itemId);
        if (!item) {
          return NextResponse.json({ error: 'Ítem no encontrado' }, { status: 404 });
        }
        if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
          return NextResponse.json({ error: 'Fecha inválida' }, { status: 400 });
        }
        const retireDateStr = calculateRetireDate(dateStr, item.ruleId);
        data.batches.push({
          id: makeId('b'),
          itemId: item.id,
          dateStr,
          monthYearOnly: Boolean(monthYearOnly),
          retireDateStr,
          note: note ? String(note).trim() : '',
          createdAt: new Date().toISOString(),
        });
        await writeStoreData(data);
        return NextResponse.json({ success: true, data });
      }

      case 'resolve_batch': {
        const { batchId, resolution } = body;
        const idx = data.batches.findIndex((b) => b.id === batchId);
        if (idx === -1) {
          return NextResponse.json({ error: 'Lote no encontrado' }, { status: 404 });
        }
        const batch = data.batches[idx];
        const item = data.items.find((i) => i.id === batch.itemId);
        const zone = data.zones.find((z) => z.id === item?.zoneId);
        const level = data.levels.find((l) => l.id === item?.levelId);

        data.batches.splice(idx, 1);
        data.logs.unshift({
          id: makeId('log'),
          itemName: item?.name || 'Producto',
          zoneName: zone?.name || 'Zona',
          levelName: level?.name || 'Nivel',
          dateStr: batch.dateStr,
          retireDateStr: batch.retireDateStr,
          action: resolution === 'retired' ? 'retired' : 'sold',
          timestamp: new Date().toISOString(),
        });
        await writeStoreData(data);
        return NextResponse.json({ success: true, data });
      }

      case 'delete_batch': {
        const { batchId } = body;
        data.batches = data.batches.filter((b) => b.id !== batchId);
        await writeStoreData(data);
        return NextResponse.json({ success: true, data });
      }

      case 'add_item': {
        const { zoneId, levelId, name, ruleId } = body;
        const cleanName = String(name || '').trim();
        if (!cleanName) {
          return NextResponse.json({ error: 'Escribe el nombre corto del producto' }, { status: 400 });
        }
        const levelItems = data.items.filter((i) => i.levelId === levelId);
        data.items.push({
          id: makeId('it'),
          zoneId,
          levelId,
          name: cleanName,
          ruleId: (ruleId as RuleId) || 'before_fv_3',
          order: levelItems.length + 1,
        });
        await writeStoreData(data);
        return NextResponse.json({ success: true, data });
      }

      case 'update_item': {
        const { itemId, name, ruleId, levelId } = body;
        const item = data.items.find((i) => i.id === itemId);
        if (!item) {
          return NextResponse.json({ error: 'Ítem no encontrado' }, { status: 404 });
        }
        if (name && String(name).trim()) {
          item.name = String(name).trim();
        }
        if (ruleId && ruleId !== item.ruleId) {
          item.ruleId = ruleId as RuleId;
          // Recalcular fechas de retiro de sus lotes activos
          data.batches.forEach((b) => {
            if (b.itemId === item.id) {
              b.retireDateStr = calculateRetireDate(b.dateStr, item.ruleId);
            }
          });
        }
        if (levelId && levelId !== item.levelId) {
          const targetLevel = data.levels.find((l) => l.id === levelId);
          if (targetLevel) {
            item.levelId = targetLevel.id;
            item.zoneId = targetLevel.zoneId;
          }
        }
        await writeStoreData(data);
        return NextResponse.json({ success: true, data });
      }

      case 'delete_item': {
        const { itemId } = body;
        data.items = data.items.filter((i) => i.id !== itemId);
        data.batches = data.batches.filter((b) => b.itemId !== itemId);
        await writeStoreData(data);
        return NextResponse.json({ success: true, data });
      }

      case 'add_level': {
        const { zoneId, name, defaultRuleId } = body;
        const cleanName = String(name || '').trim();
        if (!cleanName) {
          return NextResponse.json({ error: 'Falta el nombre del nivel' }, { status: 400 });
        }
        const zoneLevels = data.levels.filter((l) => l.zoneId === zoneId);
        data.levels.push({
          id: makeId('lvl'),
          zoneId,
          name: cleanName,
          order: zoneLevels.length + 1,
          defaultRuleId: (defaultRuleId as RuleId) || 'before_fv_3',
        });
        await writeStoreData(data);
        return NextResponse.json({ success: true, data });
      }

      case 'update_level': {
        const { levelId, name, defaultRuleId } = body;
        const level = data.levels.find((l) => l.id === levelId);
        if (!level) {
          return NextResponse.json({ error: 'Nivel no encontrado' }, { status: 404 });
        }
        if (name && String(name).trim()) level.name = String(name).trim();
        if (defaultRuleId) level.defaultRuleId = defaultRuleId as RuleId;
        await writeStoreData(data);
        return NextResponse.json({ success: true, data });
      }

      case 'delete_level': {
        const { levelId } = body;
        const itemIdsToRemove = new Set(data.items.filter((i) => i.levelId === levelId).map((i) => i.id));
        data.levels = data.levels.filter((l) => l.id !== levelId);
        data.items = data.items.filter((i) => i.levelId !== levelId);
        data.batches = data.batches.filter((b) => !itemIdsToRemove.has(b.itemId));
        await writeStoreData(data);
        return NextResponse.json({ success: true, data });
      }

      case 'add_zone': {
        const { name, emoji, locationNote, defaultRuleId, color } = body;
        const cleanName = String(name || '').trim();
        if (!cleanName) {
          return NextResponse.json({ error: 'Falta el nombre de la zona' }, { status: 400 });
        }
        const zoneId = makeId('z');
        const levelId = makeId('lvl');
        data.zones.push({
          id: zoneId,
          name: cleanName,
          emoji: (emoji || '📦').trim(),
          locationNote: (locationNote || '').trim(),
          defaultRuleId: (defaultRuleId as RuleId) || 'before_fv_5',
          order: data.zones.length + 1,
          color: color || 'emerald',
        });
        data.levels.push({
          id: levelId,
          zoneId,
          name: 'Nivel 1',
          order: 1,
          defaultRuleId: (defaultRuleId as RuleId) || 'before_fv_5',
        });
        await writeStoreData(data);
        return NextResponse.json({ success: true, data });
      }

      case 'update_settings': {
        const { warnDaysBeforeRetire, storeName } = body;
        if (typeof warnDaysBeforeRetire === 'number') {
          data.settings.warnDaysBeforeRetire = Math.max(1, Math.min(15, warnDaysBeforeRetire));
        }
        if (storeName && String(storeName).trim()) {
          data.settings.storeName = String(storeName).trim();
        }
        await writeStoreData(data);
        return NextResponse.json({ success: true, data });
      }

      case 'reset_seed': {
        const fresh = structuredClone(INITIAL_SEED_DATA);
        await writeStoreData(fresh);
        return NextResponse.json({ success: true, data: fresh });
      }

      default:
        return NextResponse.json({ error: `Acción no soportada: ${action}` }, { status: 400 });
    }
  } catch (error: any) {
    console.error('Error POST /api/store:', error);
    return NextResponse.json({ error: error.message || 'Error guardando cambios' }, { status: 500 });
  }
}
