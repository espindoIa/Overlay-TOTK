import { OverlaySettings, PlayerProfile, SpoilerSettings } from '../types/totk';

const STORAGE_KEYS = {
  profiles: 'purahpad_profiles_v1',
  activeProfileId: 'purahpad_active_profile_v1',
  spoilers: 'purahpad_spoilers_v1',
  overlay: 'purahpad_overlay_v1',
};

export const DEFAULT_SPOILER_SETTINGS: SpoilerSettings = {
  level: 2,
  naturalExplorationMode: false,
  maskedTopics: {
    story: true,
    bosses: false,
    temples: false,
    depths: false,
    equipment: false,
    secrets: true,
  },
  revealedIds: [],
};

export const DEFAULT_OVERLAY_SETTINGS: OverlaySettings = {
  viewMode: 'expanded',
  opacity: 0.96,
  uiScale: 1,
  clickThroughPreview: false,
  detectEmulator: 'auto',
  hotkeys: {
    toggleOverlay: 'F9',
    quickSearch: 'Ctrl+K',
    toggleClickThrough: 'Alt+T',
    toggleMinimap: 'Alt+M',
    gamepadCombo: 'L1 + R1 + Select',
  },
  customPresets: [],
};

export function createDefaultProfile(name = 'Aventura Principal'): PlayerProfile {
  return {
    id: `prof-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    updatedAt: new Date().toISOString(),
    hearts: 3, staminaWheels: 1, batteryCells: 1, rupees: 0,
    korokCount: 0, bubbulGemsCount: 0, addisonSignsCount: 0, compendiumCount: 0,
    currentRegion: 'Hyrule Central', currentLayer: 'sky',
    playerCoords: { x: 0, y: -1300, z: 0 },
    progressionStyle: 'balanced', sessionMinutes: 60,
    unlockedSages: { tulin: false, yunobo: false, sidon: false, riju: false, mineru: false },
    purahPadUpgrades: { camera: false, autobuild: false, sensorPlus: false, herosPath: false, travelMedallionCount: 0 },
    completedPoiIds: [], shrineStatuses: {}, completedQuestSteps: {},
    ownedArmorPieces: {}, inventory: {}, wantedMaterials: {}, favorites: [], notes: {}, activeRoute: [],
    recentHistory: [],
  };
}

type SavedState = {
  profiles: PlayerProfile[];
  activeProfileId: string;
  spoilers: SpoilerSettings;
  overlay: OverlaySettings;
};

const record = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);
const layer = (value: unknown) => value === 'surface' || value === 'sky' || value === 'depths';
const coords = (value: unknown) => record(value) && ['x', 'y', 'z'].every(key =>
  typeof value[key] === 'number' && Number.isFinite(value[key])
);
const strings = (value: unknown) => Array.isArray(value) ? value.filter(v => typeof v === 'string') : [];
function validEntries<T>(value: unknown, guard: (element: unknown) => element is T): Record<string, T> {
  return record(value) ? Object.fromEntries(Object.entries(value).filter((entry): entry is [string, T] => guard(entry[1]))) : {};
}

export function normalizeSavedState(input: unknown): SavedState | null {
  if (!record(input) || !Array.isArray(input.profiles)) return null;
  const seen = new Set<string>();
  const profiles: PlayerProfile[] = [];
  for (const item of input.profiles) {
    if (!record(item) || typeof item.id !== 'string' || !item.id || seen.has(item.id)) continue;
    seen.add(item.id);
    const base = createDefaultProfile(typeof item.name === 'string' && item.name.trim() ? item.name.trim() : undefined);
    const profile = { ...base, id: item.id } as PlayerProfile;
    for (const key of ['hearts', 'staminaWheels', 'batteryCells', 'rupees', 'korokCount', 'bubbulGemsCount', 'addisonSignsCount', 'compendiumCount'] as const) {
      const value = item[key];
      if (typeof value === 'number' && Number.isFinite(value)) profile[key] = Math.max(0, value);
    }
    if (typeof item.currentRegion === 'string') profile.currentRegion = item.currentRegion;
    if (layer(item.currentLayer)) profile.currentLayer = item.currentLayer as PlayerProfile['currentLayer'];
    if (coords(item.playerCoords)) profile.playerCoords = item.playerCoords as PlayerProfile['playerCoords'];
    if (typeof item.updatedAt === 'string') profile.updatedAt = item.updatedAt;
    if (typeof item.progressionStyle === 'string') profile.progressionStyle = item.progressionStyle as PlayerProfile['progressionStyle'];
    if (item.sessionMinutes === 15 || item.sessionMinutes === 30 || item.sessionMinutes === 60 || item.sessionMinutes === 120) profile.sessionMinutes = item.sessionMinutes;
    profile.completedPoiIds = strings(item.completedPoiIds);
    profile.favorites = strings(item.favorites);
    profile.unlockedSages = { ...base.unlockedSages, ...validEntries(item.unlockedSages, v => typeof v === 'boolean') };
    profile.purahPadUpgrades = { ...base.purahPadUpgrades, ...validEntries(item.purahPadUpgrades, (v): v is boolean | number => typeof v === 'boolean' || typeof v === 'number') };
    profile.inventory = validEntries(item.inventory, (v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0);
    profile.ownedArmorPieces = validEntries(item.ownedArmorPieces, (v): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 4);
    profile.wantedMaterials = validEntries(item.wantedMaterials, (v): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0);
    profile.notes = validEntries(item.notes, v => typeof v === 'string');
    profile.completedQuestSteps = validEntries(item.completedQuestSteps, v => typeof v === 'boolean');
    profile.shrineStatuses = validEntries(item.shrineStatuses, (v): v is PlayerProfile['shrineStatuses'][string] => record(v) && ['discovered', 'activated', 'completed', 'chestLooted'].every(key => typeof v[key] === 'boolean'));
    profile.activeRoute = Array.isArray(item.activeRoute) ? item.activeRoute.filter(w => record(w) &&
      typeof w.id === 'string' && typeof w.poiId === 'string' && typeof w.namePt === 'string' && layer(w.layer) && coords(w.coords)) : [];
    profile.recentHistory = Array.isArray(item.recentHistory) ? item.recentHistory.filter(h => record(h) &&
      typeof h.label === 'string' && typeof h.module === 'string' && typeof h.timestamp === 'string') : [];
    profiles.push(profile);
  }
  if (!profiles.length) return null;

  const spoilerInput = record(input.spoilers) ? input.spoilers : {};
  const overlayInput = record(input.overlay) ? input.overlay : {};
  const spoilers: SpoilerSettings = {
    level: spoilerInput.level === 1 || spoilerInput.level === 2 || spoilerInput.level === 3 ? spoilerInput.level : DEFAULT_SPOILER_SETTINGS.level,
    naturalExplorationMode: typeof spoilerInput.naturalExplorationMode === 'boolean' ? spoilerInput.naturalExplorationMode : false,
    maskedTopics: { ...DEFAULT_SPOILER_SETTINGS.maskedTopics, ...validEntries(spoilerInput.maskedTopics, v => typeof v === 'boolean') },
    revealedIds: strings(spoilerInput.revealedIds),
  };
  const overlay: OverlaySettings = {
    ...DEFAULT_OVERLAY_SETTINGS,
    viewMode: ['expanded', 'compact', 'map', 'minimap', 'second_monitor'].includes(String(overlayInput.viewMode))
      ? overlayInput.viewMode as OverlaySettings['viewMode'] : 'expanded',
    detectEmulator: ['auto', 'ryujinx', 'yuzu', 'sudachi', 'manual'].includes(String(overlayInput.detectEmulator))
      ? overlayInput.detectEmulator as OverlaySettings['detectEmulator'] : 'auto',
    opacity: typeof overlayInput.opacity === 'number' ? Math.max(0.35, Math.min(1, overlayInput.opacity)) : DEFAULT_OVERLAY_SETTINGS.opacity,
    uiScale: typeof overlayInput.uiScale === 'number' ? Math.max(0.85, Math.min(1.15, overlayInput.uiScale)) : 1,
    customPresets: Array.isArray(overlayInput.customPresets) ? overlayInput.customPresets.filter(v =>
      record(v) && typeof v.id === 'string' && typeof v.name === 'string'
      && Array.isArray(v.categories) && v.categories.every(c => typeof c === 'string')
      && Array.isArray(v.layers) && v.layers.length > 0 && v.layers.every(layer)
    ) : [],
  };
  const activeProfileId = profiles.some(profile => profile.id === input.activeProfileId)
    ? String(input.activeProfileId) : profiles[0].id;
  return { profiles, activeProfileId, spoilers, overlay };
}

export function loadPersistedState(): SavedState {
  const base = createDefaultProfile();
  try {
    if (typeof window !== 'undefined') {
      const read = (key: string) => {
        const value = localStorage.getItem(key);
        try { return value ? JSON.parse(value) : undefined; } catch { return undefined; }
      };
      const saved = normalizeSavedState({
        profiles: read(STORAGE_KEYS.profiles) ?? [base],
        activeProfileId: localStorage.getItem(STORAGE_KEYS.activeProfileId),
        spoilers: read(STORAGE_KEYS.spoilers),
        overlay: read(STORAGE_KEYS.overlay),
      });
      if (saved) return saved;
    }
  } catch {
    // Storage may be unavailable in private contexts.
  }
  return { profiles: [base], activeProfileId: base.id, spoilers: DEFAULT_SPOILER_SETTINGS, overlay: DEFAULT_OVERLAY_SETTINGS };
}

export function savePersistedState(state: {
  profiles: PlayerProfile[];
  activeProfileId: string;
  spoilers: SpoilerSettings;
  overlay: OverlaySettings;
}): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    localStorage.setItem(STORAGE_KEYS.profiles, JSON.stringify(state.profiles));
    localStorage.setItem(STORAGE_KEYS.activeProfileId, state.activeProfileId);
    localStorage.setItem(STORAGE_KEYS.spoilers, JSON.stringify(state.spoilers));
    localStorage.setItem(STORAGE_KEYS.overlay, JSON.stringify(state.overlay));
  } catch {
    // Storage quota exceeded or restricted iframe context
  }
}
