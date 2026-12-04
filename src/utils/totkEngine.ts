import { ALL_MAP_POIS, EXPECTED_CATEGORY_TOTALS } from '../data/worldPois';
import { ARMOR_SETS } from '../data/armor';
import { WEAPONS_CATALOG, FUSION_MATERIALS } from '../data/weaponsAndFusion';
import { COOKING_EFFECT_META, COOKING_INGREDIENTS, CURATED_RECIPES } from '../data/cooking';
import { ENEMIES_CATALOG, GUIDE_QUESTS } from '../data/combatAndQuests';
import { FARMING_STRATEGIES, ZONAI_BLUEPRINTS, ZONAI_DEVICES } from '../data/zonaiAndFarming';
import {
  AppModuleId,
  ArmorSet,
  CookingEffectId,
  Coordinates3D,
  FusionMaterial,
  MapLayer,
  MapPoi,
  PlayerProfile,
  PoiCategory,
  SpoilerSettings,
  SpoilerTopic,
  WeaponItem,
} from '../types/totk';

// ======================== 1. CARTOGRAPHIC COORDINATE MATH ========================
export const HYRULE_BOUNDS = {
  minX: -5000,
  maxX: 5000,
  minY: -4000,
  maxY: 4000,
};

export function hyruleToNormalized(x: number, y: number): { nx: number; ny: number } {
  const nx = (x - HYRULE_BOUNDS.minX) / (HYRULE_BOUNDS.maxX - HYRULE_BOUNDS.minX);
  // In Hyrule, +Y is North (top of map = ny 0), -Y is South (bottom of map = ny 1)
  const ny = (HYRULE_BOUNDS.maxY - y) / (HYRULE_BOUNDS.maxY - HYRULE_BOUNDS.minY);
  return { nx, ny };
}

export function normalizedToHyrule(nx: number, ny: number): { x: number; y: number } {
  const x = Math.round(HYRULE_BOUNDS.minX + nx * (HYRULE_BOUNDS.maxX - HYRULE_BOUNDS.minX));
  const y = Math.round(HYRULE_BOUNDS.maxY - ny * (HYRULE_BOUNDS.maxY - HYRULE_BOUNDS.minY));
  return { x, y };
}

export function distance2D(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.round(Math.hypot(a.x - b.x, a.y - b.y));
}

export function formatCoords(c: Coordinates3D, altitudeKnown = true): string {
  const fmt = (n: number) => (n < 0 ? `-${String(Math.abs(n)).padStart(4, '0')}` : String(n).padStart(4, '0'));
  return [fmt(c.x), fmt(c.y), ...(altitudeKnown ? [fmt(c.z)] : [])].join(', ');
}

export function formatPoiCoords(poi: MapPoi): string {
  return formatCoords(poi.coords, poi.altitudeKnown);
}

export function matchesLocationQuery(poi: MapPoi, normalizedQuery: string): boolean {
  const haystack = normalizeText([
    poi.namePt, poi.nameEn, poi.region, poi.subcategory, poi.itemName,
    ...(poi.rewards ?? []), poi.hintGuided, formatPoiCoords(poi),
    poi.coords.x, poi.coords.y, ...(poi.altitudeKnown === false ? [] : [poi.coords.z]),
  ].join(' '));
  return normalizedQuery.split(/[\s,]+/).filter(Boolean).every(term => haystack.includes(term));
}

export function isLocationMasked(level: number, topic: SpoilerTopic | undefined, id: string, settings: SpoilerSettings): boolean {
  return !settings.revealedIds.includes(id) && (
    level > settings.level || Boolean(topic && settings.maskedTopics[topic])
  );
}

export function guideMapReference(coords: Coordinates3D, layer: MapLayer, label: string): MapPoi {
  return {
    id: `reference-${layer}-${coords.x}-${coords.y}-${coords.z}-${normalizeText(label)}`,
    coords, layer, namePt: label, nameEn: 'Ponto de referência do guia',
    category: 'secret', region: 'Referência', difficulty: 'low', spoilerLevel: 1,
    hintSubtle: 'Compare este ponto com as instruções do guia.',
    hintGuided: 'A coordenada corresponde ao ponto indicado no guia, como uma loja ou entrada.',
    fullSolution: 'Use a indicação da ficha para localizar o lugar no jogo.',
    accessNotes: '', nearestTeleport: '', verified: false, gameVersion: '',
    sourceRef: 'Guia PT-BR', acquisition: 'reference',
  };
}

// ======================== 2. REAL TOTK COOKING & ELIXIR ENGINE ========================
export interface CookingSimulationResult {
  valid: boolean;
  dishNamePt: string;
  isElixir: boolean;
  isDubious: boolean;
  heartsRestored: number;
  yellowHearts: number;
  staminaBonusWheels: number;
  gloomRecovered: number;
  effect: CookingEffectId;
  effectLabelPt: string;
  effectTier: 0 | 1 | 2 | 3;
  durationSec: number;
  durationFormatted: string;
  sellPrice: number;
  effectsCancelled: boolean;
  guaranteedCritical: boolean;
  criticalNote: string;
  preservationWarnings: string[];
  ruleNotes: string[];
}

export function formatDuration(seconds: number): string {
  if (seconds <= 0) return 'Instantâneo';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function simulateCooking(
  ingredientIds: string[],
  options: { bloodMoon?: boolean } = {}
): CookingSimulationResult {
  if (ingredientIds.length === 0 || ingredientIds.length > 5) {
    return {
      valid: false,
      dishNamePt: 'Selecione de 1 a 5 ingredientes',
      isElixir: false,
      isDubious: false,
      heartsRestored: 0,
      yellowHearts: 0,
      staminaBonusWheels: 0,
      gloomRecovered: 0,
      effect: 'none',
      effectLabelPt: '—',
      effectTier: 0,
      durationSec: 0,
      durationFormatted: '—',
      sellPrice: 0,
      effectsCancelled: false,
      guaranteedCritical: false,
      criticalNote: '',
      preservationWarnings: [],
      ruleNotes: ['A panela aceita entre 1 e 5 ingredientes.'],
    };
  }

  const items = ingredientIds
    .map((id) => COOKING_INGREDIENTS.find((i) => i.id === id))
    .filter((x): x is NonNullable<typeof x> => Boolean(x));

  const hasCritter = items.some((i) => i.kind === 'critter');
  const hasMonster = items.some((i) => i.kind === 'monster_part');
  const hasFood = items.some((i) => i.kind === 'food' || i.kind === 'seasoning');
  const hasDragonHorn = items.some((i) => i.id === 'ing-dragon-horn');
  const hasGoldenApple = items.some((i) => i.id === 'ing-golden-apple');
  const preservationWarnings = Array.from(
    new Set(items.filter((i) => i.preserveForUpgrade).map((i) => `${i.namePt}: ${i.preserveForUpgrade}`))
  );

  // Rule: Elixir requires Critter + Monster Part (no mixing random food with monster parts)
  const isElixir = hasCritter && hasMonster && !hasFood;
  const isDubious =
    (hasMonster && !hasCritter) ||
    (hasCritter && !hasMonster) ||
    (hasMonster && hasFood && !hasCritter);

  if (isDubious) {
    return {
      valid: true,
      dishNamePt: 'Comida Duvidosa (Dubious Food)',
      isElixir: false,
      isDubious: true,
      heartsRestored: 1,
      yellowHearts: 0,
      staminaBonusWheels: 0,
      gloomRecovered: 0,
      effect: 'none',
      effectLabelPt: 'Efeito perdido (receita incompatível)',
      effectTier: 0,
      durationSec: 0,
      durationFormatted: 'Instantâneo',
      sellPrice: 2,
      effectsCancelled: false,
      guaranteedCritical: false,
      criticalNote: 'Misturar partes de monstro sem insetos/lagartos (ou insetos sem parte de monstro) gera Comida Duvidosa.',
      preservationWarnings,
      ruleNotes: ['Para fazer um Elixir, combine ao menos 1 inseto/lagarto/sapo com 1 parte de monstro (sem alimentos comuns).'],
    };
  }

  const distinctEffects = Array.from(new Set(items.map((i) => i.effect).filter((e) => e !== 'none')));
  const effectsCancelled = distinctEffects.length > 1;
  const activeEffect: CookingEffectId = effectsCancelled ? 'none' : (distinctEffects[0] ?? 'none');

  const rawHearts = items.reduce((sum, i) => sum + i.hearts, 0);
  // Cooked food doubles raw heart value in TotK
  let heartsRestored = Math.round(rawHearts * 2 * 4) / 4;
  let yellowHearts = 0;
  let staminaBonusWheels = 0;
  let gloomRecovered = 0;
  let effectTier: 0 | 1 | 2 | 3 = 0;
  let durationSec = 0;

  const totalPotency = items
    .filter((i) => i.effect === activeEffect)
    .reduce((sum, i) => sum + i.potency, 0);

  const meta = COOKING_EFFECT_META[activeEffect];
  const ruleNotes: string[] = [];

  if (effectsCancelled) {
    ruleNotes.push(
      `Regra de Cancelamento: você misturou efeitos diferentes (${distinctEffects.map((e) => COOKING_EFFECT_META[e].labelPt.split(' ')[0]).join(' + ')}). Eles se anularam — o prato apenas cura corações.`
    );
  }

  if (activeEffect === 'hearty') {
    heartsRestored = 40; // Full heal indicator
    yellowHearts = totalPotency;
    effectTier = 1;
    ruleNotes.push('Efeito Vigoroso (Hearty): cura 100% da vida atual + corações amarelos extras.');
  } else if (activeEffect === 'sunny') {
    gloomRecovered = totalPotency;
    effectTier = 1;
    ruleNotes.push(`Restaura até ${gloomRecovered} corações quebrados por Gloom.`);
  } else if (activeEffect === 'energizing') {
    staminaBonusWheels = Math.round(totalPotency * 0.2 * 10) / 10;
    effectTier = 1;
    ruleNotes.push(`Recupera ~${staminaBonusWheels.toFixed(1)} roda(s) de vigor imediatamente.`);
  } else if (activeEffect === 'enduring') {
    staminaBonusWheels = Math.round((1 + totalPotency * 0.1) * 10) / 10;
    effectTier = 1;
    ruleNotes.push('Enche o vigor completamente e adiciona vigor amarelo extra.');
  } else if (activeEffect !== 'none') {
    const [t1, t2, t3] = meta.tierThresholds;
    if (totalPotency >= t3 && meta.maxTier >= 3) effectTier = 3;
    else if (totalPotency >= t2 && meta.maxTier >= 2) effectTier = 2;
    else if (totalPotency >= t1) effectTier = 1;

    durationSec = items.reduce((sum, i) => sum + i.durationSec, 0);
    if (hasDragonHorn) {
      durationSec = 1800; // Dragon Horn overrides to 30:00
      ruleNotes.push('Chifre de Dragão garante duração fixa de 30:00 minutos!');
    }
  }

  const guaranteedCritical = Boolean(options.bloodMoon || hasGoldenApple || hasDragonHorn);
  let criticalNote = 'Chance base de crítico aleatório (~10%). Cozinhe entre 23:30 e 00:15 da Lua de Sangue ou use Maçã Dourada para 100%.';
  if (guaranteedCritical) {
    if (activeEffect !== 'none' && durationSec > 0 && !hasDragonHorn) {
      durationSec += 300;
      criticalNote = 'CRÍTICO GARANTIDO (+5:00 de duração extra ou +1 nível de efeito)!';
    } else if (activeEffect === 'hearty') {
      yellowHearts += 1;
      criticalNote = 'CRÍTICO GARANTIDO (+1 coração amarelo extra)!';
    } else {
      heartsRestored += 3;
      criticalNote = 'CRÍTICO GARANTIDO (+3 corações extras na cura)!';
    }
  }

  // TotK sell price multiplier by number of ingredients (1.2x, 1.3x, 1.4x, 1.6x, 1.8x)
  const sellMultipliers = [0, 1.2, 1.3, 1.4, 1.6, 1.8];
  const rawPrice = items.reduce((sum, i) => sum + i.sellPrice, 0);
  const sellPrice = Math.max(2, Math.floor((rawPrice * sellMultipliers[items.length]) / 10) * 10 || Math.round(rawPrice * sellMultipliers[items.length]));

  const prefix = activeEffect !== 'none' ? `${meta.labelPt.split(' ')[0]} ` : '';
  const dishNamePt = isElixir
    ? `Elixir ${prefix.trim() || 'Simples'}`
    : items.every((i) => i.id.includes('meat'))
      ? `${prefix}Espeto de Carne`
      : `${prefix}Prato Refogado (${items.length} itens)`;

  return {
    valid: true,
    dishNamePt,
    isElixir,
    isDubious: false,
    heartsRestored,
    yellowHearts,
    staminaBonusWheels,
    gloomRecovered,
    effect: activeEffect,
    effectLabelPt: meta.labelPt,
    effectTier,
    durationSec,
    durationFormatted: formatDuration(durationSec),
    sellPrice,
    effectsCancelled,
    guaranteedCritical,
    criticalNote,
    preservationWarnings,
    ruleNotes,
  };
}

// ======================== 3. SMART FUSION CALCULATOR ========================
export interface FusionContext {
  isWet: boolean;
  isLowDurability: boolean;
  isLastHit: boolean;
  isFlurryRush: boolean;
  isSneakstrike: boolean;
  hasBoneProficiency: boolean; // Radiant / Evil Spirit 2*
  attackUpLevel: 0 | 1 | 2 | 3; // Food or Armor +20% / +30% / +50%
}

export interface FusionCalculation {
  displayedAttack: number;
  trueDamagePerHit: number;
  finalDurability: number;
  traitMultiplierApplied: string;
  activeSynergies: string[];
  classMultiplierNote: string;
  shieldOrArrowSummary: string;
}

export function calculateFusion(
  weapon: WeaponItem,
  material: FusionMaterial | null,
  ctx: FusionContext
): FusionCalculation {
  const matAtk = material ? material.fuseAttack : 0;
  const activeSynergies: string[] = [];

  // Special handling for Shields & Bows
  if (weapon.type === 'shield') {
    return {
      displayedAttack: weapon.baseAttack,
      trueDamagePerHit: matAtk,
      finalDurability: weapon.durability,
      traitMultiplierApplied: 'Escudo (Defesa / Utilitário)',
      activeSynergies: material?.shieldEffect ? [material.shieldEffect] : ['Defesa base intacta'],
      classMultiplierNote: 'Fusão em escudo prioriza mobilidade (Foguete, Carrinho), clima (Rubi/Safira) ou bloqueio elemental.',
      shieldOrArrowSummary: material?.shieldEffect ?? 'Funda Foguete, Rubi, Safira ou Carrinho para máxima utilidade.',
    };
  }

  if (weapon.type === 'bow') {
    const shots = weapon.traitId === 'multishot_5' ? 5 : weapon.traitId === 'multishot_3' ? 3 : 1;
    const atkMult = ctx.attackUpLevel === 3 ? 1.5 : ctx.attackUpLevel === 2 ? 1.3 : ctx.attackUpLevel === 1 ? 1.2 : 1;
    const boneMult = ctx.hasBoneProficiency && material?.isBone ? 1.8 : 1;
    const perArrow = Math.round((weapon.baseAttack + matAtk) * atkMult * boneMult);
    if (shots > 1) activeSynergies.push(`Disparo ${shots}× multiplica o dano do material fundido em cada flecha!`);
    if (boneMult > 1) activeSynergies.push('Proficiência Óssea (+80%) aplicada à flecha com osso!');
    if (atkMult > 1) activeSynergies.push(`Ataque Lv.${ctx.attackUpLevel} (+${Math.round((atkMult - 1) * 100)}%)`);
    return {
      displayedAttack: weapon.baseAttack + matAtk,
      trueDamagePerHit: perArrow * shots,
      finalDurability: weapon.durability,
      traitMultiplierApplied: `${shots}× flechas × ${perArrow} = ${perArrow * shots} por disparo`,
      activeSynergies,
      classMultiplierNote: 'Headshots (tiro na cabeça) dobram o dano novamente (2×).',
      shieldOrArrowSummary: material?.arrowBonus ?? `Adiciona +${matAtk} de dano por flecha disparada.`,
    };
  }

  // Melee Weapon Calculation
  let fuseBonus = matAtk;
  let traitMult = 1;
  let traitLabel = 'Sem multiplicador condicional ativo';

  if (weapon.traitId === 'strong_fusion' && material) {
    fuseBonus = matAtk * 2;
    traitLabel = 'Fusão Forte: material fundido dobrado (2×)!';
    activeSynergies.push('Fusão Forte (Gerudo): dobra o bônus do material sem condição!');
  }

  if (weapon.traitId === 'zonai_resonance' && material?.isZonai) {
    fuseBonus += 10;
    activeSynergies.push('Ressonância Zonaite: +10 de ataque extra com material Zonai!');
  }

  let displayedBase = weapon.baseAttack + fuseBonus;

  if (weapon.traitId === 'water_warrior' && ctx.isWet) {
    traitMult *= 2;
    traitLabel = 'Guerreiro das Águas (2× dano total quando molhado!)';
    activeSynergies.push('Molhado / Poder de Sidon: dobra o dano total!');
  }

  if (weapon.traitId === 'breaking_point' && (ctx.isLowDurability || ctx.isLastHit)) {
    const mult = ctx.isLastHit ? 4 : 2;
    traitMult *= mult;
    traitLabel = ctx.isLastHit
      ? 'Ponto de Ruptura (ÚLTIMO GOLPE = 4× DANO TOTAL!)'
      : 'Ponto de Ruptura (Últimos 3 golpes = 2× dano!)';
    activeSynergies.push(traitLabel);
  }

  if (weapon.traitId === 'improved_flurry' && ctx.isFlurryRush) {
    traitMult *= 2;
    traitLabel = 'Golpe Aprimorado: 2× durante Flurry Rush!';
    activeSynergies.push('Flurry Rush Real: dano dobrado!');
  }

  if (ctx.isSneakstrike) {
    const sneakMult = weapon.traitId === 'improved_sneakstrike' ? 16 : 8;
    traitMult *= sneakMult;
    traitLabel = `Golpe Furtivo (${sneakMult}× dano!)`;
    activeSynergies.push(`Sneakstrike ${sneakMult}× ativo!`);
  }

  const displayedAttack = Math.round(displayedBase * (weapon.traitId === 'water_warrior' && ctx.isWet ? 2 : weapon.traitId === 'breaking_point' && ctx.isLowDurability ? 2 : 1));

  // Real hidden TotK class multipliers (1H = 1.0, 2H = 1.05, Spear = 0.753)
  const classMult = weapon.type === 'two_handed' ? 1.05 : weapon.type === 'spear' ? 0.75 : 1.0;
  const boneMult = ctx.hasBoneProficiency && material?.isBone ? 1.8 : 1.0;
  const atkMult = ctx.attackUpLevel === 3 ? 1.5 : ctx.attackUpLevel === 2 ? 1.3 : ctx.attackUpLevel === 1 ? 1.2 : 1.0;

  if (boneMult > 1) activeSynergies.push('Proficiência Óssea (Radiant/Evil Spirit 2★): ×1.8!');
  if (atkMult > 1) activeSynergies.push(`Bônus de Ataque Lv.${ctx.attackUpLevel}: ×${atkMult}!`);

  const trueDamagePerHit = Math.round(displayedBase * traitMult * classMult * boneMult * atkMult);

  // Durability math
  let durabilityAdded = material ? material.durabilityBonus : 0;
  if (material?.id === 'mat-gibdo-bone') {
    durabilityAdded = 0;
    activeSynergies.push('Aviso: Osso de Gibdo quebra após 1 único golpe corpo a corpo (use em flechas!).');
  } else if (weapon.id === 'wpn-gerudo-scimitar-pristine' && material) {
    durabilityAdded = 5;
  } else if (weapon.id === 'wpn-master-sword') {
    durabilityAdded = material ? 25 : 0;
  }

  return {
    displayedAttack,
    trueDamagePerHit,
    finalDurability: weapon.durability + durabilityAdded,
    traitMultiplierApplied: traitLabel,
    activeSynergies,
    classMultiplierNote:
      weapon.type === 'spear'
        ? 'Lanças exibem número maior no inventário, mas causam ~0,75× por estocada (compensado pela alta velocidade).'
        : weapon.type === 'two_handed'
          ? 'Armas de 2 mãos causam ~1,05× real por golpe sobre o valor exibido.'
          : 'Espadas de 1 mão causam 1,0× exato do valor exibido com escudo livre.',
    shieldOrArrowSummary: material?.elementalEffect
      ? `Efeito elemental ativo: ${material.elementalEffect.toUpperCase()}`
      : 'Dano físico puro',
  };
}

// ======================== 4. ARMOR UPGRADE PLANNER ========================
export interface ArmorUpgradePlan {
  totalRupeesRemaining: number;
  currentTotalDefense: number;
  maxTotalDefense: number;
  missingMaterials: { itemId: string; namePt: string; required: number; owned: number; missing: number }[];
}

export function computeArmorUpgradePlan(
  set: ArmorSet,
  ownedLevels: Record<string, number>,
  inventory: Record<string, number>
): ArmorUpgradePlan {
  let totalRupeesRemaining = 0;
  let currentTotalDefense = 0;
  const maxTotalDefense = set.pieces.length * set.defenseByLevel[4];
  const reqMap = new Map<string, { namePt: string; required: number }>();

  for (const piece of set.pieces) {
    const lvl = ownedLevels[piece.id] ?? -1; // -1 means not owned yet
    if (lvl >= 0) {
      currentTotalDefense += set.defenseByLevel[Math.min(4, lvl)];
    }
    if (!set.upgradable) continue;
    const startLvl = Math.max(0, lvl);
    for (const tier of set.upgradeCostsPerPiece) {
      if (tier.level > startLvl) {
        totalRupeesRemaining += tier.rupees;
        for (const m of tier.materials) {
          const prev = reqMap.get(m.itemId);
          reqMap.set(m.itemId, { namePt: m.namePt, required: (prev?.required ?? 0) + m.qty });
        }
      }
    }
  }

  const missingMaterials = Array.from(reqMap.entries()).map(([itemId, info]) => {
    const owned = inventory[itemId] ?? 0;
    return {
      itemId,
      namePt: info.namePt,
      required: info.required,
      owned,
      missing: Math.max(0, info.required - owned),
    };
  });

  return {
    totalRupeesRemaining,
    currentTotalDefense,
    maxTotalDefense,
    missingMaterials,
  };
}

// ======================== 5. UNIVERSAL BILINGUAL SEARCH ========================
export function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export interface UniversalSearchResult {
  id: string;
  titlePt: string;
  subtitle: string;
  module: AppModuleId;
  targetId: string;
  coords?: Coordinates3D;
  layer?: MapLayer;
  spoilerMasked?: boolean;
  altitudeKnown?: boolean;
  score: number;
}

const INTENT_SYNONYMS: [string[], string[]][] = [
  [['frio', 'neve', 'gelo', 'hebra'], ['snowquill', 'spicy', 'frio', 'pena de neve']],
  [['calor', 'deserto', 'gerudo'], ['chilly', 'hidromelao', 'gerudo']],
  [['fogo', 'lava', 'vulcao', 'eldin', 'chamas'], ['flamebreaker', 'fireproof', 'antichamas']],
  [['ataque', 'dano', 'forca', 'mighty', 'nivel 3'], ['mighty', 'bananas', 'fierce deity', 'scimitar', 'lynel']],
  [['diamante', 'rupia', 'dinheiro', 'gema'], ['talus', 'diamante', 'gourmet', 'rupias']],
  [['intacta', 'intactas', 'pristine'], ['intacta', 'pristine', 'gerudo', 'guarda real']],
  [['bateria', 'zonaite', 'hoverbike', 'voar', 'moto'], ['zonaite', 'hoverbike', 'ventilador', 'bateria']],
  [['gloom', 'miasma', 'profundezas', 'escuro'], ['sundelion', 'depths', 'profundezas', 'lightroot']],
  [['lynel', 'centaleao'], ['lynel', 'centaleao', 'coliseu']],
];

export function searchKnowledgeBase(
  rawQuery: string,
  spoilerSettings: SpoilerSettings
): UniversalSearchResult[] {
  const q = normalizeText(rawQuery);
  if (!q) return [];

  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  const expandedTokens = new Set<string>(tokens);
  for (const [triggers, synonyms] of INTENT_SYNONYMS) {
    if (triggers.some((t) => q.includes(t))) {
      synonyms.forEach((s) => expandedTokens.add(s));
    }
  }

  const results: UniversalSearchResult[] = [];
  const scoreMatch = (haystack: string): number => {
    const norm = normalizeText(haystack);
    if (norm.includes(q)) return 100;
    let score = 0;
    for (const tok of tokens) {
      if (norm.includes(tok)) score += 35;
    }
    for (const syn of expandedTokens) {
      if (!tokens.includes(syn) && norm.includes(syn)) score += 20;
    }
    return score;
  };

  const isMasked = (level: number, topic: SpoilerTopic | undefined, id: string) => isLocationMasked(level, topic, id, spoilerSettings);

  for (const armor of ARMOR_SETS) {
    const s = scoreMatch(`${armor.namePt} ${armor.nameEn} ${armor.effect} ${armor.setBonus} ${armor.recommendedFor.join(' ')}`);
    if (s >= 20) {
      results.push({
        id: `res-${armor.id}`,
        titlePt: armor.namePt,
        subtitle: `Armadura · ${armor.effect}`,
        module: 'armor',
        targetId: armor.id,
        coords: armor.pieces[0]?.coords,
        layer: armor.pieces[0]?.layer,
        spoilerMasked: isMasked(armor.spoilerLevel, 'equipment', armor.id),
        score: s + 8,
      });
    }
  }

  for (const wpn of WEAPONS_CATALOG) {
    const s = scoreMatch(`${wpn.namePt} ${wpn.nameEn} ${wpn.traitNamePt} ${wpn.condition} ${wpn.recommendedFusions.join(' ')}`);
    if (s >= 20) {
      results.push({
        id: `res-${wpn.id}`,
        titlePt: wpn.namePt,
        subtitle: `Equipamento · Base ${wpn.baseAttack} · ${wpn.traitNamePt}`,
        module: 'weapons',
        targetId: wpn.id,
        coords: wpn.locations[0]?.coords,
        layer: wpn.locations[0]?.layer,
        score: s + 6,
      });
    }
  }

  for (const rec of CURATED_RECIPES) {
    const s = scoreMatch(`${rec.namePt} ${rec.nameEn} ${rec.effect} ${rec.useCase} ${rec.optionalNotes}`);
    if (s >= 20) {
      results.push({
        id: `res-${rec.id}`,
        titlePt: rec.namePt,
        subtitle: `Receita · ${rec.useCase}`,
        module: 'cooking',
        targetId: rec.id,
        score: s + 7,
      });
    }
  }

  for (const enemy of ENEMIES_CATALOG) {
    const s = scoreMatch(`${enemy.namePt} ${enemy.nameEn} ${enemy.weaknesses.join(' ')} ${enemy.drops.join(' ')}`);
    if (s >= 20) {
      results.push({
        id: `res-${enemy.id}`,
        titlePt: enemy.namePt,
        subtitle: `Combate · ${enemy.hp.toLocaleString('pt-BR')} HP · ${enemy.difficulty}`,
        module: 'combat',
        targetId: enemy.id,
        coords: enemy.locations[0]?.coords,
        layer: enemy.locations[0]?.layer,
        spoilerMasked: isMasked(enemy.spoilerLevel, enemy.spoilerTopic, enemy.id),
        score: s + 6,
      });
    }
  }

  for (const bp of ZONAI_BLUEPRINTS) {
    const s = scoreMatch(`${bp.namePt} ${bp.nameEn} ${bp.category} ${bp.pros.join(' ')}`);
    if (s >= 20) {
      results.push({
        id: `res-${bp.id}`,
        titlePt: bp.namePt,
        subtitle: `Construção Zonai · ${bp.autobuildZonaiteCost} Zonaite`,
        module: 'zonai',
        targetId: bp.id,
        score: s + 5,
      });
    }
  }

  for (const farm of FARMING_STRATEGIES) {
    const s = scoreMatch(`${farm.titlePt} ${farm.resourceType} ${farm.yieldEstimate} ${farm.region}`);
    if (s >= 20) {
      results.push({
        id: `res-${farm.id}`,
        titlePt: farm.titlePt,
        subtitle: `Farming · ${farm.yieldEstimate}`,
        module: 'farming',
        targetId: farm.id,
        coords: farm.coords,
        layer: farm.layer,
        score: s + 7,
      });
    }
  }

  for (const quest of GUIDE_QUESTS) {
    const s = scoreMatch(`${quest.titlePt} ${quest.titleEn} ${quest.chapterRef} ${quest.rewards.join(' ')}`);
    if (s >= 20) {
      results.push({
        id: `res-${quest.id}`,
        titlePt: quest.titlePt,
        subtitle: `Guia · ${quest.chapterRef}`,
        module: 'guides',
        targetId: quest.id,
        coords: quest.coords,
        layer: quest.layer,
        spoilerMasked: isMasked(quest.spoilerLevel, quest.spoilerTopic, quest.id),
        score: s + 5,
      });
    }
  }

  for (const poi of ALL_MAP_POIS) {
    const s = matchesLocationQuery(poi, q) ? 105 : poi.acquisition ? 0 : scoreMatch(`${poi.namePt} ${poi.nameEn} ${poi.region} ${poi.subcategory ?? ''}`);
    if (s >= 35) {
      results.push({
        id: `res-${poi.id}`,
        titlePt: poi.namePt,
        subtitle: `Mapa (${poi.layer === 'surface' ? 'Superfície' : poi.layer === 'sky' ? 'Céu' : 'Profundezas'}) · ${poi.region}`,
        module: 'map',
        targetId: poi.id,
        coords: poi.coords,
        altitudeKnown: poi.altitudeKnown,
        layer: poi.layer,
        spoilerMasked: isMasked(poi.spoilerLevel, poi.spoilerTopic, poi.id),
        score: s,
      });
    }
  }

  return results.sort((a, b) => Number(Boolean(a.spoilerMasked)) - Number(Boolean(b.spoilerMasked)) || b.score - a.score).slice(0, 24);
}

// ======================== 6. CONTEXTUAL PROGRESSION ASSISTANT ========================
export interface ContextualRecommendation {
  id: string;
  priority: 'alta' | 'media' | 'oportunidade';
  title: string;
  reason: string;
  estimatedMinutes: number;
  actionModule: AppModuleId;
  targetId?: string;
}

export function generateContextualRecommendations(
  profile: PlayerProfile,
  allPois: MapPoi[] = ALL_MAP_POIS
): ContextualRecommendation[] {
  const recs: ContextualRecommendation[] = [];

  if (!profile.unlockedSages.tulin) {
    recs.push({
      id: 'rec-tulin',
      priority: 'alta',
      title: 'Priorize o Templo do Vento (Tulin em Hebra)',
      reason: 'Você ainda não desbloqueou o Voto de Tulin — a rajada horizontal no planador acelera 100% da exploração e facilita chegar às ilhas do céu.',
      estimatedMinutes: 60,
      actionModule: 'guides',
      targetId: 'quest-temple-wind',
    });
  }

  if (!profile.purahPadUpgrades.autobuild) {
    recs.push({
      id: 'rec-autobuild',
      priority: 'alta',
      title: 'Desbloqueie o Autobuild na Grande Mina Central',
      reason: 'Sem o Autobuild você não consegue salvar a Hoverbike (9 Zonaite) nem colher 130 maçãs de uma vez no Monte Satori.',
      estimatedMinutes: 30,
      actionModule: 'map',
      targetId: 'depths-central-mine',
    });
  }

  if (profile.staminaWheels < 2) {
    recs.push({
      id: 'rec-stamina-2',
      priority: 'alta',
      title: `Priorize Vigor até 2,0 rodas (atual: ${profile.staminaWheels.toFixed(1)})`,
      reason: '2 rodas completas de vigor são o requisito obrigatório para puxar a Espada Mestra e garantem conforto em escaladas e bullet-time.',
      estimatedMinutes: 30,
      actionModule: 'map',
      targetId: 'tower-lookout-landing',
    });
  }

  if (profile.batteryCells < 4) {
    recs.push({
      id: 'rec-battery',
      priority: 'media',
      title: `Amplie sua bateria Zonai (atual: ${profile.batteryCells}/16 células)`,
      reason: 'Derrote chefes reencontrados nas Profundezas (+100 Cargas = 1 célula cheia) ou Frox (+20) para voar longas distâncias de Hoverbike.',
      estimatedMinutes: 30,
      actionModule: 'farming',
      targetId: 'farm-zonaite-battery',
    });
  }

  // Nearest uncompleted Shrine or Tower in current layer
  const completedSet = new Set(profile.completedPoiIds);
  const nearbyUnfinished = allPois
    .filter((p) => p.layer === profile.currentLayer && !completedSet.has(p.id) && (p.category === 'shrine' || p.category === 'tower' || p.category === 'lightroot'))
    .map((p) => ({ poi: p, dist: distance2D(profile.playerCoords, p.coords) }))
    .sort((a, b) => a.dist - b.dist)[0];

  if (nearbyUnfinished) {
    recs.push({
      id: `rec-near-${nearbyUnfinished.poi.id}`,
      priority: 'oportunidade',
      title: `Objetivo próximo (${nearbyUnfinished.dist}m): ${nearbyUnfinished.poi.namePt}`,
      reason: `Ponto pendente mais próximo da sua posição atual (${profile.playerCoords.x}, ${profile.playerCoords.y}) em ${nearbyUnfinished.poi.region}.`,
      estimatedMinutes: 15,
      actionModule: 'map',
      targetId: nearbyUnfinished.poi.id,
    });
  }

  if (profile.rupees < 800) {
    recs.push({
      id: 'rec-rupees',
      priority: 'media',
      title: 'Rota rápida de Rupias (Rare Stone Talus)',
      reason: `Seu saldo atual (${profile.rupees} rupias) limita compras de armaduras regionais e aprimoramentos nas Grandes Fadas.`,
      estimatedMinutes: 15,
      actionModule: 'farming',
      targetId: 'farm-rare-talus-rupees',
    });
  }

  // Filter / rank by selected session window
  return recs
    .filter((r) => r.estimatedMinutes <= profile.sessionMinutes || profile.sessionMinutes >= 60)
    .slice(0, 5);
}

// ======================== 7. OFFICIAL VS EXTENDED COMPLETION ========================
export interface CompletionMetrics {
  shrinesDone: number;
  shrinesTotal: number;
  lightrootsDone: number;
  lightrootsTotal: number;
  towersDone: number;
  towersTotal: number;
  templesDone: number;
  templesTotal: number;
  armorPiecesOwned: number;
  armorPiecesTotal: number;
  officialMapPercent: number;
  extendedCompletionPercent: number;
}

export function calculateCompletionMetrics(profile: PlayerProfile): CompletionMetrics {
  const completed = new Set(profile.completedPoiIds);
  const shrines = ALL_MAP_POIS.filter((p) => p.category === 'shrine');
  const lightroots = ALL_MAP_POIS.filter((p) => p.category === 'lightroot');
  const towers = ALL_MAP_POIS.filter((p) => p.category === 'tower');
  const temples = ALL_MAP_POIS.filter((p) => p.category === 'temple');

  const shrinesDone = shrines.filter((p) => completed.has(p.id) || profile.shrineStatuses[p.id]?.completed).length;
  const lightrootsDone = lightroots.filter((p) => completed.has(p.id)).length;
  const towersDone = towers.filter((p) => completed.has(p.id)).length;
  const templesDone = Object.values(profile.unlockedSages).filter(Boolean).length;

  const allArmorPieces = ARMOR_SETS.flatMap((s) => s.pieces);
  const armorPiecesOwned = allArmorPieces.filter((p) => (profile.ownedArmorPieces[p.id] ?? -1) >= 0).length;

  // TotK official map % weights every map discovery equally (~0.04% each; Koroks = 1000 seeds ~40% of map)
  const officialPoints =
    shrinesDone * 0.04 +
    lightrootsDone * 0.04 +
    towersDone * 0.04 +
    templesDone * 0.08 +
    Math.min(1000, profile.korokCount) * 0.04;
  const officialMapPercent = Math.min(100, Math.round(officialPoints * 100) / 100);

  // Extended completion includes Shrines, Lightroots, Towers, Temples, Armor, Bubbul Gems, Compendium
  const extScore =
    (shrinesDone / 152) * 28 +
    (lightrootsDone / 120) * 18 +
    (towersDone / 15) * 10 +
    (templesDone / 5) * 15 +
    (armorPiecesOwned / Math.max(1, allArmorPieces.length)) * 12 +
    (Math.min(147, profile.bubbulGemsCount) / 147) * 7 +
    (Math.min(509, profile.compendiumCount) / 509) * 5 +
    (Math.min(1000, profile.korokCount) / 1000) * 5;

  return {
    shrinesDone,
    shrinesTotal: shrines.length,
    lightrootsDone,
    lightrootsTotal: lightroots.length,
    towersDone,
    towersTotal: towers.length,
    templesDone,
    templesTotal: temples.length,
    armorPiecesOwned,
    armorPiecesTotal: allArmorPieces.length,
    officialMapPercent,
    extendedCompletionPercent: Math.min(100, Math.round(extScore * 10) / 10),
  };
}

// ======================== 8. AUTOMATED KNOWLEDGE BASE VALIDATION ========================
export interface DataValidationReport {
  totalEntities: number;
  duplicateIds: string[];
  outOfBoundsCoords: string[];
  brokenMirrorLinks: string[];
  invalidLayers: string[];
  coverageByCategory: {
    category: string;
    expected: number;
    registered: number;
    verified: number;
    status: 'integral' | 'representativo';
    note: string;
  }[];
  passed: boolean;
}

export function validateKnowledgeBase(): DataValidationReport {
  const seen = new Set<string>();
  const duplicateIds: string[] = [];
  const outOfBoundsCoords: string[] = [];
  const brokenMirrorLinks: string[] = [];
  const invalidLayers: string[] = [];

  const poiById = new Map<string, MapPoi>();
  for (const poi of ALL_MAP_POIS) {
    if (seen.has(poi.id)) duplicateIds.push(poi.id);
    seen.add(poi.id);
    poiById.set(poi.id, poi);

    if (
      poi.coords.x < HYRULE_BOUNDS.minX ||
      poi.coords.x > HYRULE_BOUNDS.maxX ||
      poi.coords.y < HYRULE_BOUNDS.minY ||
      poi.coords.y > HYRULE_BOUNDS.maxY
    ) {
      outOfBoundsCoords.push(poi.id);
    }

    if (!['surface', 'sky', 'depths'].includes(poi.layer)) {
      invalidLayers.push(poi.id);
    }
  }

  for (const poi of ALL_MAP_POIS) {
    if (poi.mirrorId) {
      const mirror = poiById.get(poi.mirrorId);
      if (!mirror || mirror.mirrorId !== poi.id || mirror.coords.x !== poi.coords.x || mirror.coords.y !== poi.coords.y) {
        brokenMirrorLinks.push(poi.id);
      }
    }
  }

  const coverageByCategory = Object.entries(EXPECTED_CATEGORY_TOTALS).map(([category, info]) => {
    const matching = ALL_MAP_POIS.filter((p) => p.category === (category as PoiCategory));
    const verified = matching.filter((p) => p.verified).length;
    return {
      category,
      expected: info.expected,
      registered: matching.length,
      verified,
      status: matching.length >= info.expected ? ('integral' as const) : ('representativo' as const),
      note: info.note,
    };
  });

  const totalEntities =
    ALL_MAP_POIS.length +
    ARMOR_SETS.length +
    WEAPONS_CATALOG.length +
    FUSION_MATERIALS.length +
    COOKING_INGREDIENTS.length +
    CURATED_RECIPES.length +
    ENEMIES_CATALOG.length +
    GUIDE_QUESTS.length +
    ZONAI_DEVICES.length +
    ZONAI_BLUEPRINTS.length +
    FARMING_STRATEGIES.length;

  return {
    totalEntities,
    duplicateIds,
    outOfBoundsCoords,
    brokenMirrorLinks,
    invalidLayers,
    coverageByCategory,
    passed:
      duplicateIds.length === 0 &&
      outOfBoundsCoords.length === 0 &&
      brokenMirrorLinks.length === 0 &&
      invalidLayers.length === 0,
  };
}
