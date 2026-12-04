import { ARMOR_SETS } from './armor';
import { WEAPONS_CATALOG } from './weaponsAndFusion';
import rows from './equipmentLocations.json';
import type { MapLayer, MapPoi } from '../types/totk';

export const EQUIPMENT_MAP_SOURCE = 'https://zeldacentral.com/games/tears-of-the-kingdom/map/';
export const equipmentNameKey = (name: string) => name.toLowerCase().normalize('NFD')
  .replace(/\p{Diacritic}/gu, '').replace(/[’']/g, '').replace(/\s*\((?:pristine|decayed|intact[ao])\)\s*$/i, '').trim();

const translations = new Map([
  ...WEAPONS_CATALOG.map(item => [equipmentNameKey(item.nameEn), item.namePt] as const),
  ...ARMOR_SETS.flatMap(set => set.pieces.map(piece => [equipmentNameKey(piece.nameEn), piece.namePt] as const)),
  ['opal', 'Opala'], ['amber', 'Âmbar'], ['ruby', 'Rubi'], ['sapphire', 'Safira'],
  ['diamond', 'Diamante'], ['bomb flower', 'Flor-bomba'], ['zonaite', 'Zonaíta'],
  ['sage’s will', 'Vontade do Sábio'], ["sages will", 'Vontade do Sábio'],
  ['royal broadsword', 'Espada real'], ['hylian shield', 'Escudo hyliano'],
  ['dusk bow', 'Arco do crepúsculo'],
] as const);

const regionCenters = [
  ['Hyrule Central', -260, 240], ['Cerros de Hyrule', -2000, 690],
  ['Hebra e Tabantha', -3650, 2480], ['Grande Floresta de Hyrule', 410, 2440],
  ['Eldin e Akkala', 2910, 2630], ['Lanayru', 3450, 570],
  ['Necluda Oeste', 1650, -1470], ['Necluda Leste e Monte Lanayru', 3710, -1850],
  ['Faron e Lago Hylia', 760, -3270], ['Gerudo', -3700, -2390],
] as const;

function mapRegion(x: number, y: number): string {
  let result: string = regionCenters[0][0];
  let best = Infinity;
  for (const [region, cx, cy] of regionCenters) {
    const distance = (x - cx) ** 2 + (y - cy) ** 2;
    if (distance < best) {
      result = region;
      best = distance;
    }
  }
  return result;
}

export const EQUIPMENT_MAP_POIS: MapPoi[] = rows.map(row => {
  const [kind, layer, x, y, altitude, item, place] = row as [string, MapLayer, number, number, number | null, string, string];
  const chest = kind.endsWith('chest');
  const spectral = kind === 'spectral';
  const name = translations.get(equipmentNameKey(item)) ?? (item.startsWith('Treasure Map #') ? item.replace('Treasure Map', 'Mapa antigo') : item);
  const category = kind === 'armor-chest' ? 'armor' : kind === 'weapon-chest' || !chest ? 'weapon' : 'chest';
  const isSpecialChest = ['blueprint-chest', 'sage-chest', 'map-chest'].includes(kind);
  const title = spectral
    ? 'Soldado espectral · arma intacta'
    : chest ? (name ? `Baú · ${name}` : 'Baú do tesouro') : name;
  const source = item === 'Hylian Shield' && chest
    ? 'https://zeldawiki.wiki/wiki/Docks'
    : EQUIPMENT_MAP_SOURCE;
  const access = source !== EQUIPMENT_MAP_SOURCE
    ? 'Nas docas sob o Castelo de Hyrule, acenda o braseiro grande no topo da escadaria para revelar o baú.'
    : spectral
    ? 'O tipo indicado é uma possibilidade. A arma pode variar com a região e com as versões decadentes que você já quebrou.'
    : chest ? 'O marcador indica o baú. Use a camada e a altitude para distinguir cavernas, andares e passagens.'
    : 'O marcador indica um ponto de ocorrência. Disponibilidade e condição podem variar com o progresso.';
  const location = source === EQUIPMENT_MAP_SOURCE ? place : 'Docas do Castelo de Hyrule';
  const coords = source === EQUIPMENT_MAP_SOURCE ? { x, y, z: altitude ?? 0 } : { x: -153, y: 1157, z: 38 };
  return {
    id: source === EQUIPMENT_MAP_SOURCE ? `atlas-${kind}-${layer}-${x}-${y}-${altitude ?? 'na'}` : 'weapon-hylian-shield',
    namePt: title, nameEn: chest ? `Treasure Chest${item ? ' · ' + item : ''}` : item,
    itemName: !spectral && item ? item : undefined,
    category, layer, region: mapRegion(x, y), coords,
    altitudeKnown: altitude !== null || source !== EQUIPMENT_MAP_SOURCE,
    acquisition: chest ? 'chest' : spectral ? 'spectral' : 'spawn',
    subcategory: spectral ? 'Arma intacta espectral' : chest ? 'Baú do tesouro' : kind === 'shield' ? 'Escudo' : kind === 'bow' ? 'Arco e flechas' : 'Arma',
    difficulty: 'low',
    spoilerLevel: isSpecialChest ? 2 : 1,
    spoilerTopic: isSpecialChest ? 'secrets' : layer === 'depths' ? 'depths' : category === 'chest' ? undefined : 'equipment',
    hintSubtle: chest ? 'Procure o baú na camada indicada.' : 'Explore o ponto marcado.',
    hintGuided: location || 'Confira as coordenadas na camada indicada.',
    fullSolution: [location, access].filter(Boolean).join(' · '),
    accessNotes: location ? `${location} · ${access}` : access, nearestTeleport: '',
    rewards: chest && item ? [name] : undefined,
    verified: true, gameVersion: '', sourceRef: source === EQUIPMENT_MAP_SOURCE ? 'Zelda Central' : 'Zelda Wiki · Docas',
    sourceUrl: source,
  };
});

const byItem = new Map<string, MapPoi[]>();
for (const poi of EQUIPMENT_MAP_POIS) {
  if (!poi.itemName) continue;
  const key = equipmentNameKey(poi.itemName);
  const bucket = byItem.get(key) ?? [];
  bucket.push(poi);
  byItem.set(key, bucket);
}

export function equipmentSites(name: string, type: 'armor' | 'weapon'): MapPoi[] {
  return (byItem.get(equipmentNameKey(name)) ?? []).filter(poi => poi.category === type);
}
