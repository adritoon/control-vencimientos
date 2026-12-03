import { StoreData, StoreZone, ShelfLevel, TrackItem, RuleId } from './types';

function makeSeedData(): StoreData {
  const zones: StoreZone[] = [
    {
      id: 'z-embutidos',
      name: 'Embutidos',
      emoji: '🌭',
      locationNote: 'Vitrina fría derecha (Arriba)',
      defaultRuleId: 'before_fv_3',
      order: 1,
      color: 'rose',
    },
    {
      id: 'z-lacteos',
      name: 'Lácteos',
      emoji: '🥛',
      locationNote: 'Vitrina fría derecha (Centro)',
      defaultRuleId: 'before_fv_3',
      order: 2,
      color: 'sky',
    },
    {
      id: 'z-pollo-carnes',
      name: 'Pollo, Carnes y Quesos',
      emoji: '🥩',
      locationNote: 'Vitrina fría derecha (Abajo)',
      defaultRuleId: 'before_fv_3',
      order: 3,
      color: 'amber',
    },
    {
      id: 'z-panes',
      name: 'Panes',
      emoji: '🍞',
      locationNote: 'Pared izquierda (Entrada)',
      defaultRuleId: 'before_fv_1',
      order: 4,
      color: 'orange',
    },
    {
      id: 'z-leches',
      name: 'Leches',
      emoji: '🧃',
      locationNote: 'Góndola frente a panes',
      defaultRuleId: 'before_fv_5',
      order: 5,
      color: 'blue',
    },
    {
      id: 'z-galletas',
      name: 'Galletas',
      emoji: '🍪',
      locationNote: 'Esquina superior izquierda',
      defaultRuleId: 'before_fv_5',
      order: 6,
      color: 'yellow',
    },
    {
      id: 'z-frugos',
      name: 'Frugos y Jugos',
      emoji: '🥭',
      locationNote: 'Pared fondo izquierda',
      defaultRuleId: 'before_fv_5',
      order: 7,
      color: 'emerald',
    },
    {
      id: 'z-aguas',
      name: 'Aguas',
      emoji: '💧',
      locationNote: 'Pared fondo derecha',
      defaultRuleId: 'before_fv_5',
      order: 8,
      color: 'cyan',
    },
    {
      id: 'z-snacks',
      name: 'Snacks',
      emoji: '🍿',
      locationNote: 'Góndola central izquierda',
      defaultRuleId: 'before_fv_3',
      order: 9,
      color: 'lime',
    },
    {
      id: 'z-gaseosas',
      name: 'Gaseosas',
      emoji: '🥤',
      locationNote: 'Góndola central derecha',
      defaultRuleId: 'before_fv_5',
      order: 10,
      color: 'red',
    },
    {
      id: 'z-cajas',
      name: 'Cajas / Pilas / Otros',
      emoji: '🔋',
      locationNote: 'Mostrador de cajas',
      defaultRuleId: 'before_fv_5',
      order: 11,
      color: 'purple',
    },
  ];

  const levels: ShelfLevel[] = [];
  const items: TrackItem[] = [];

  const addLevel = (
    id: string,
    zoneId: string,
    name: string,
    order: number,
    defaultRuleId: RuleId,
    presetItems: { name: string; ruleId?: RuleId }[]
  ) => {
    levels.push({ id, zoneId, name, order, defaultRuleId });
    presetItems.forEach((it, idx) => {
      items.push({
        id: `${id}-it-${idx + 1}`,
        zoneId,
        levelId: id,
        name: it.name,
        ruleId: it.ruleId || defaultRuleId,
        order: idx + 1,
      });
    });
  };

  // 1. EMBUTIDOS (basado en fotos vitrina 1 & 2)
  addLevel('l-emb-1', 'z-embutidos', 'Nivel 1 (Arriba)', 1, 'before_fv_3', [
    { name: 'Margarina / Mantequilla caja (Delice / Suiza)' },
    { name: 'Hot Dog / Embutidos paquete arriba' },
  ]);
  addLevel('l-emb-2', 'z-embutidos', 'Nivel 2', 2, 'before_fv_3', [
    { name: 'Jamón Inglés Santa Isabel' },
    { name: 'Jamonada / Fiambres en paquete' },
    { name: 'Tocino / Ahumado Suiza' },
  ]);
  addLevel('l-emb-3', 'z-embutidos', 'Nivel 3', 3, 'before_fv_3', [
    { name: 'Salchicha Vienesa Santa Isabel' },
    { name: 'Salchicha con Pollo Santa Isabel' },
    { name: 'Salchicha paquete verde / tira' },
  ]);
  addLevel('l-emb-4', 'z-embutidos', 'Nivel 4', 4, 'before_fv_3', [
    { name: 'Hot Dog paquete rojo grande' },
    { name: 'Hot Dog Ahumado Suiza' },
    { name: 'Salchicha paquete azul Suiza' },
  ]);
  addLevel('l-emb-5', 'z-embutidos', 'Nivel 5 (Abajo)', 5, 'before_fv_3', [
    { name: 'Yogurt Griego Villa Fresca' },
    { name: 'Batti Mix / Postres vasito' },
    { name: 'Leches / Cajas base vitrina' },
  ]);

  // 2. LÁCTEOS (basado en foto vitrina Lácteos)
  addLevel('l-lac-1', 'z-lacteos', 'Nivel 1 (Arriba)', 1, 'before_fv_3', [
    { name: 'Yogurt vasito rojo / Pack x4' },
    { name: 'Yogurt botella chica / Griego' },
  ]);
  addLevel('l-lac-2', 'z-lacteos', 'Nivel 2', 2, 'before_fv_3', [
    { name: 'Yogurt Mini / Botellita amarilla' },
    { name: 'Batti / Postres niños' },
  ]);
  addLevel('l-lac-3', 'z-lacteos', 'Nivel 3', 3, 'before_fv_3', [
    { name: 'Yogurt Gloria 1L (Fresa / Vainilla / Durazno)' },
    { name: 'Yogurt bebible sabores' },
  ]);
  addLevel('l-lac-4', 'z-lacteos', 'Nivel 4', 4, 'before_fv_3', [
    { name: 'Yogurt Gloria Grande / Galonera' },
  ]);
  addLevel('l-lac-5', 'z-lacteos', 'Nivel 5 (Abajo)', 5, 'before_fv_3', [
    { name: 'Cajas reserva lácteos / Bolsas' },
  ]);

  // 3. POLLO, CARNES Y QUESOS (basado en foto vitrina Pollo y Carnes)
  addLevel('l-pol-1', 'z-pollo-carnes', 'Nivel 1 (Arriba)', 1, 'before_fv_3', [
    { name: 'Mantequillas y Margarinas (Sello de Oro / Laive)' },
    { name: 'Cajas de queso / lácteos arriba' },
  ]);
  addLevel('l-pol-2', 'z-pollo-carnes', 'Nivel 2', 2, 'before_fv_3', [
    { name: 'Queso Edam' },
    { name: 'Quesos frescos / envases blancos' },
  ]);
  addLevel('l-pol-3', 'z-pollo-carnes', 'Nivel 3', 3, 'before_fv_3', [
    { name: 'Queso Cheddar / Tajado Gloria' },
    { name: 'Queso Parmesano Villa Fresca' },
    { name: 'Bolas de queso / Huevos' },
  ]);
  addLevel('l-pol-4', 'z-pollo-carnes', 'Nivel 4 (Abajo - Carnes)', 4, 'before_fv_1', [
    { name: 'Pollo termoformado / Redondos', ruleId: 'before_fv_1' },
    { name: 'Milanesa de pollo / Empanizados', ruleId: 'before_fv_1' },
    { name: 'Carne de vacuno termoformada', ruleId: 'after_receipt_9' },
    { name: 'Pollo importado para el día', ruleId: 'end_of_day' },
  ]);

  // 4. PANES
  addLevel('l-pan-1', 'z-panes', 'Panes CF / Petipan / Kekes (-1d)', 1, 'before_fv_1', [
    { name: 'Panes centro de fabricación / Petipan / Chancay' },
    { name: 'Kekes Suli / Tortas / Piononos' },
  ]);
  addLevel('l-pan-2', 'z-panes', 'Panadería en bolsa (-3d)', 2, 'before_fv_3', [
    { name: 'Pan de molde / Panadería general' },
  ]);

  // 5. LECHES
  addLevel('l-lec-1', 'z-leches', 'Niveles Superiores (Cajas UHT)', 1, 'before_fv_5', [
    { name: 'Leches en caja (Gloria / Laive)' },
  ]);
  addLevel('l-lec-2', 'z-leches', 'Niveles Medios e Inferiores (Tarros/Sixpack)', 2, 'before_fv_5', [
    { name: 'Leches evaporadas / Tarros' },
  ]);

  // 6. GALLETAS
  addLevel('l-gal-1', 'z-galletas', 'Nivel Superior (Dulces / Rellenas)', 1, 'before_fv_5', [
    { name: 'Galletas dulces / Rellenas' },
  ]);
  addLevel('l-gal-2', 'z-galletas', 'Nivel Medio (Saladas / Soda)', 2, 'before_fv_5', [
    { name: 'Galletas saladas / Soda / Integrales' },
  ]);
  addLevel('l-gal-3', 'z-galletas', 'Nivel Inferior (Paquetones)', 3, 'before_fv_5', [
    { name: 'Wafers y Paquetones' },
  ]);

  // 7. FRUGOS
  addLevel('l-fru-1', 'z-frugos', 'Niveles Arriba (Cajitas)', 1, 'before_fv_5', [
    { name: 'Frugos / Néctares personales' },
  ]);
  addLevel('l-fru-2', 'z-frugos', 'Niveles Abajo (1L / Botellas)', 2, 'before_fv_5', [
    { name: 'Frugos / Jugos grandes' },
  ]);

  // 8. AGUAS
  addLevel('l-agu-1', 'z-aguas', 'Niveles Arriba (Personales)', 1, 'before_fv_5', [
    { name: 'Aguas personales (San Mateo / Cielo / San Luis)' },
  ]);
  addLevel('l-agu-2', 'z-aguas', 'Niveles Abajo (Grandes / Bidones)', 2, 'before_fv_5', [
    { name: 'Aguas 2.5L y Bidones' },
  ]);

  // 9. SNACKS
  addLevel('l-sna-1', 'z-snacks', 'Nivel Arriba y Medio (Frito Lay / Chipy)', 1, 'before_fv_3', [
    { name: 'Snacks Frito Lay (Lays / Doritos / Cheetos)' },
    { name: 'Snacks Chipy / Piqueos' },
  ]);
  addLevel('l-sna-2', 'z-snacks', 'Otros Snacks (-5d)', 2, 'before_fv_5', [
    { name: 'Chifles / Mani / Snacks otras marcas' },
  ]);

  // 10. GASEOSAS
  addLevel('l-gas-1', 'z-gaseosas', 'Niveles Arriba (Personales / 500ml)', 1, 'before_fv_5', [
    { name: 'Gaseosas personales' },
  ]);
  addLevel('l-gas-2', 'z-gaseosas', 'Niveles Abajo (1.5L - 3L)', 2, 'before_fv_5', [
    { name: 'Gaseosas familiares (Inca Kola / Coca-Cola / Oro)' },
  ]);

  // 11. CAJAS / PILAS / ESPECIALES
  addLevel('l-caj-1', 'z-cajas', 'Mostrador de Cajas', 1, 'before_fv_5', [
    { name: 'Pilas (-1 mes antes)', ruleId: 'before_fv_30' },
    { name: 'Tamales / Humitas / Lunchs (-1d)', ruleId: 'before_fv_1' },
    { name: 'Pizzas refrigeradas CF (-2d)', ruleId: 'before_fv_2' },
    { name: 'Cigarros / Golosinas caja (-5d)', ruleId: 'before_fv_5' },
  ]);

  return {
    zones,
    levels,
    items,
    batches: [],
    logs: [],
    settings: {
      storeName: 'Mi Tienda Mass',
      warnDaysBeforeRetire: 3,
      whatsappPhone: '',
    },
  };
}

export const INITIAL_SEED_DATA: StoreData = makeSeedData();
