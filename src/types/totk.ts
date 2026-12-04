export type MapLayer = 'surface' | 'sky' | 'depths';

export type PoiCategory =
  | 'shrine'
  | 'lightroot'
  | 'tower'
  | 'temple'
  | 'geoglyph'
  | 'fairy'
  | 'bargainer'
  | 'settlement'
  | 'stable'
  | 'chasm'
  | 'boss'
  | 'armor'
  | 'weapon'
  | 'chest'
  | 'dispenser'
  | 'resource'
  | 'collectible'
  | 'secret';

export type SpoilerLevel = 1 | 2 | 3;

export type SpoilerTopic =
  | 'story'
  | 'bosses'
  | 'temples'
  | 'depths'
  | 'equipment'
  | 'secrets';

export type OverlayViewMode =
  | 'expanded'
  | 'compact'
  | 'map'
  | 'minimap'
  | 'second_monitor'
  | 'quick_search';

export type AppModuleId =
  | 'map'
  | 'armor'
  | 'weapons'
  | 'cooking'
  | 'combat'
  | 'guides'
  | 'zonai'
  | 'farming'
  | 'progress'
  | 'settings';

export type ProgressionStyle =
  | 'balanced'
  | 'free_exploration'
  | 'main_story'
  | 'combat'
  | 'equipment'
  | 'zonai'
  | 'depths'
  | 'collectibles'
  | 'completion_100'
  | 'natural_discovery';

export interface Coordinates3D {
  x: number;
  y: number;
  z: number;
}

export interface MapPoi {
  id: string;
  namePt: string;
  nameEn: string;
  category: PoiCategory;
  subcategory?: string;
  layer: MapLayer;
  region: string;
  coords: Coordinates3D;
  mirrorId?: string; // Links Surface Shrine <-> Depths Lightroot
  shrineNumber?: number;
  difficulty: 'low' | 'medium' | 'high' | 'extreme';
  spoilerLevel: SpoilerLevel;
  spoilerTopic?: SpoilerTopic;
  hintSubtle: string;
  hintGuided: string;
  fullSolution: string;
  accessNotes: string;
  nearestTeleport: string;
  prerequisites?: string[];
  recommendedGear?: string[];
  rewards?: string[];
  respawn?: string;
  image?: string;
  relatedIds?: string[];
  verified: boolean;
  gameVersion: string;
  sourceRef: string;
  sourceUrl?: string;
  itemName?: string;
  acquisition?: 'chest' | 'spawn' | 'spectral' | 'reference';
  altitudeKnown?: boolean;
}

export interface ArmorUpgradeCost {
  level: 1 | 2 | 3 | 4;
  rupees: number;
  materials: { itemId: string; namePt: string; qty: number }[];
}

export interface ArmorSet {
  id: string;
  namePt: string;
  nameEn: string;
  pieces: { id: string; slot: 'head' | 'body' | 'legs'; namePt: string; nameEn: string; coords: Coordinates3D; layer: MapLayer; region: string; howToGet: string; priceRupees?: number }[];
  baseDefensePerPiece: number;
  defenseByLevel: [number, number, number, number, number]; // 0*, 1*, 2*, 3*, 4* per piece
  upgradable: boolean;
  effect: string;
  effectCategory: 'cold' | 'heat' | 'flame' | 'shock' | 'attack' | 'stealth' | 'climbing' | 'swim' | 'slip' | 'glide' | 'gloom' | 'battery' | 'bone' | 'defense' | 'utility';
  setBonus: string;
  stage: 'early' | 'mid' | 'late';
  easeOfAcquisition: 1 | 2 | 3 | 4 | 5;
  costBenefitScore: number;
  recommendedFor: string[];
  alternatives: string[];
  upgradeCostsPerPiece: ArmorUpgradeCost[];
  spoilerLevel: SpoilerLevel;
  image?: string;
  verified: boolean;
}

export type WeaponType = 'one_handed' | 'two_handed' | 'spear' | 'bow' | 'shield';

export type WeaponTraitId =
  | 'none'
  | 'strong_fusion'
  | 'water_warrior'
  | 'desperate_strength'
  | 'breaking_point'
  | 'improved_flurry'
  | 'improved_sneakstrike'
  | 'zonai_resonance'
  | 'bone_weapon'
  | 'wind_razor'
  | 'multishot_3'
  | 'multishot_5'
  | 'long_range';

export interface WeaponItem {
  id: string;
  namePt: string;
  nameEn: string;
  type: WeaponType;
  condition: 'decayed' | 'pristine' | 'legendary' | 'unique' | 'zonai';
  baseAttack: number; // Guard power for shields
  durability: number;
  rangeRating: 'short' | 'medium' | 'long' | 'extreme';
  traitId: WeaponTraitId;
  traitNamePt: string;
  traitDesc: string;
  rarity: 'common' | 'rare' | 'legendary' | 'unique';
  stage: 'early' | 'mid' | 'late';
  repairableByOctorok: boolean;
  replaceableAt: string;
  locations: { label: string; region: string; layer: MapLayer; coords: Coordinates3D }[];
  recommendedFusions: string[];
  pros: string[];
  cons: string[];
  image?: string;
  verified: boolean;
}

export interface FusionMaterial {
  id: string;
  namePt: string;
  nameEn: string;
  category: 'monster_horn' | 'monster_part' | 'gem' | 'elemental_fruit' | 'zonai' | 'special';
  fuseAttack: number;
  durabilityBonus: number;
  isZonai?: boolean;
  isBone?: boolean;
  isBlade?: boolean;
  isHammer?: boolean;
  elementalEffect?: 'fire' | 'ice' | 'shock' | 'water' | 'bomb' | 'smoke' | 'confuse' | 'light' | 'wind';
  arrowBonus?: string;
  shieldEffect?: string;
  source: string;
  region: string;
  layer: MapLayer;
  coords: Coordinates3D;
  rarity: 'common' | 'uncommon' | 'rare' | 'boss';
  keepForUpgrades?: string;
  applications: string[];
  image?: string;
}

export type CookingEffectId =
  | 'none'
  | 'hearty'
  | 'energizing'
  | 'enduring'
  | 'mighty'
  | 'tough'
  | 'hasty'
  | 'sneaky'
  | 'spicy'
  | 'chilly'
  | 'fireproof'
  | 'electro'
  | 'sticky'
  | 'sunny'
  | 'bright';

export interface CookingIngredient {
  id: string;
  namePt: string;
  nameEn: string;
  kind: 'food' | 'critter' | 'monster_part' | 'seasoning' | 'dragon_part' | 'mineral';
  hearts: number; // in full hearts (e.g. 0.5, 1, 2)
  effect: CookingEffectId;
  potency: number; // exact TotK effect potency points
  durationSec: number; // duration added when cooked
  sellPrice: number;
  critChanceBonus?: number; // e.g., Golden Apple = 100%
  preserveForUpgrade?: string;
  locations: { label: string; region: string; layer: MapLayer; coords: Coordinates3D }[];
  image?: string;
}

export interface CuratedRecipe {
  id: string;
  namePt: string;
  nameEn: string;
  isElixir: boolean;
  effect: CookingEffectId;
  requiredIngredients: string[];
  optionalNotes: string;
  useCase: string;
  image?: string;
}

export interface EnemyEntry {
  id: string;
  namePt: string;
  nameEn: string;
  category: 'boss' | 'miniboss' | 'elite' | 'common';
  variants: string[];
  hp: number;
  difficulty: 'low' | 'medium' | 'high' | 'extreme';
  weaknesses: string[];
  resistances: string[];
  dangerousAttacks: string[];
  strategySteps: string[];
  recommendedGear: string[];
  recommendedFood: string[];
  drops: string[];
  locations: { label: string; region: string; layer: MapLayer; coords: Coordinates3D }[];
  respawn: string;
  spoilerLevel: SpoilerLevel;
  spoilerTopic?: SpoilerTopic;
  image?: string;
}

export interface CombatTechnique {
  id: string;
  namePt: string;
  nameEn: string;
  inputsSwitch: string;
  inputsXbox: string;
  inputsDualSense: string;
  summary: string;
  timingCue: string;
  bestAgainst: string[];
}

export interface GuideQuest {
  id: string;
  chapterRef: string;
  titlePt: string;
  titleEn: string;
  category: 'main_temple' | 'main_story' | 'side_adventure' | 'fairy' | 'armor_hunt' | 'geoglyph';
  region: string;
  layer: MapLayer;
  coords: Coordinates3D;
  npc: string;
  prerequisites: string[];
  recommendedGear: string[];
  rewards: string[];
  steps: { id: string; text: string; hintSubtle?: string }[];
  spoilerLevel: SpoilerLevel;
  spoilerTopic?: SpoilerTopic;
  image?: string;
}

export interface ZonaiDevice {
  id: string;
  namePt: string;
  nameEn: string;
  functionPt: string;
  energyDraw: 'none' | 'low' | 'medium' | 'high' | 'single_use';
  energyNote: string;
  dispensers: { name: string; region: string; layer: MapLayer; coords: Coordinates3D }[];
  bestUses: string[];
  limitations: string;
}

export interface ZonaiBlueprint {
  id: string;
  namePt: string;
  nameEn: string;
  category: 'air' | 'land' | 'water' | 'combat' | 'mining' | 'utility';
  parts: { deviceId: string; namePt: string; qty: number }[];
  autobuildZonaiteCost: number;
  batteryDrainPerMin: string;
  assemblySteps: string[];
  partOrientationTip: string;
  pros: string[];
  cons: string[];
  economicAlternative: string;
  image?: string;
}

export interface FarmingStrategy {
  id: string;
  titlePt: string;
  resourceType: 'rupees' | 'zonaite' | 'arrows' | 'weapons' | 'fusion' | 'cooking' | 'dragons' | 'gems';
  region: string;
  layer: MapLayer;
  coords: Coordinates3D;
  yieldEstimate: string;
  efficiency: 'high' | 'very_high' | 'medium';
  difficulty: 'low' | 'medium' | 'high';
  respawn: string;
  requirements: string[];
  routeSteps: string[];
  preservationWarning?: string;
  alternatives: string[];
  image?: string;
}

export interface ShrineStatus {
  discovered: boolean;
  activated: boolean;
  completed: boolean;
  chestLooted: boolean;
}

export interface RouteWaypoint {
  id: string;
  poiId: string;
  namePt: string;
  layer: MapLayer;
  coords: Coordinates3D;
  note?: string;
}

export interface SavedFilterPreset {
  id: string;
  name: string;
  categories: PoiCategory[];
  layers: MapLayer[];
  hideCompleted: boolean;
  maxSpoilerLevel: SpoilerLevel;
}

export interface PlayerProfile {
  id: string;
  name: string;
  updatedAt: string;
  hearts: number;
  staminaWheels: number; // 1.0 to 3.0
  batteryCells: number; // 1 to 16 (full green + blue)
  rupees: number;
  korokCount: number;
  bubbulGemsCount: number;
  addisonSignsCount: number;
  compendiumCount: number;
  currentRegion: string;
  currentLayer: MapLayer;
  playerCoords: Coordinates3D;
  progressionStyle: ProgressionStyle;
  sessionMinutes: 15 | 30 | 60 | 120;
  unlockedSages: {
    tulin: boolean;
    yunobo: boolean;
    sidon: boolean;
    riju: boolean;
    mineru: boolean;
  };
  purahPadUpgrades: {
    camera: boolean;
    autobuild: boolean;
    sensorPlus: boolean;
    herosPath: boolean;
    travelMedallionCount: number;
  };
  completedPoiIds: string[];
  shrineStatuses: Record<string, ShrineStatus>;
  completedQuestSteps: Record<string, boolean>;
  ownedArmorPieces: Record<string, number>; // pieceId -> upgrade level 0..4
  inventory: Record<string, number>; // material/ingredient/device id -> qty
  wantedMaterials: Record<string, number>; // material id -> target qty
  favorites: string[];
  notes: Record<string, string>;
  activeRoute: RouteWaypoint[];
  recentHistory: { label: string; module: AppModuleId; targetId?: string; timestamp: string }[];
}

export interface SpoilerSettings {
  level: SpoilerLevel; // 1 subtle, 2 guided, 3 full
  naturalExplorationMode: boolean;
  maskedTopics: Record<SpoilerTopic, boolean>;
  revealedIds: string[];
}

export interface OverlaySettings {
  viewMode: OverlayViewMode;
  opacity: number; // 0.35 to 1.0
  uiScale: number; // 0.85 to 1.15
  clickThroughPreview: boolean;
  detectEmulator: 'auto' | 'ryujinx' | 'yuzu' | 'sudachi' | 'manual';
  hotkeys: {
    toggleOverlay: string;
    quickSearch: string;
    toggleClickThrough: string;
    toggleMinimap: string;
    gamepadCombo: string;
  };
  customPresets: SavedFilterPreset[];
}
