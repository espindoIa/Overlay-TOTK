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
    hearts: 6,
    staminaWheels: 1.4,
    batteryCells: 2,
    rupees: 640,
    korokCount: 28,
    bubbulGemsCount: 9,
    addisonSignsCount: 6,
    compendiumCount: 42,
    currentRegion: 'Hyrule Central',
    currentLayer: 'surface',
    playerCoords: { x: -254, y: 120, z: 19 },
    progressionStyle: 'balanced',
    sessionMinutes: 60,
    unlockedSages: {
      tulin: false,
      yunobo: false,
      sidon: false,
      riju: false,
      mineru: false,
    },
    purahPadUpgrades: {
      camera: true,
      autobuild: false,
      sensorPlus: false,
      herosPath: false,
      travelMedallionCount: 0,
    },
    completedPoiIds: ['tower-lookout-landing', 'shrine-004'],
    shrineStatuses: {
      'shrine-004': { discovered: true, activated: true, completed: true, chestLooted: true },
    },
    completedQuestSteps: {
      'p1-s1': true,
      'p1-s2': true,
    },
    ownedArmorPieces: {
      'hylian-hood': 1,
      'hylian-tunic': 1,
      'hylian-trousers': 0,
    },
    inventory: {
      'ing-apple': 24,
      'ing-golden-apple': 3,
      'ing-mighty-bananas': 12,
      'ing-spicy-pepper': 9,
      'ing-sundelion': 14,
      'ing-hearty-truffle': 4,
      'ing-fireproof-lizard': 5,
      'ing-bokoblin-guts': 6,
      'ing-raw-gourmet-meat': 5,
      'mat-amber': 18,
      'mat-bokoblin-horn': 15,
      'mat-zonaite': 42,
      'dev-fan': 12,
      'dev-steering-stick': 6,
      'dev-rocket': 8,
      'dev-big-wheel': 6,
      'dev-balloon': 5,
      'dev-homing-cart': 3,
      'dev-construct-head': 3,
      'dev-beam-emitter': 4,
    },
    wantedMaterials: {
      'mat-amber': 50,
      'ing-sundelion': 30,
      'mat-large-zonaite': 20,
    },
    favorites: ['armor-snowquill', 'rec-mighty-lv3-bananas', 'bp-hoverbike', 'weapon-hylian-shield'],
    notes: {
      'weapon-hylian-shield': 'Pegar nas docas do Castelo antes de ir para Eldin.',
    },
    activeRoute: [
      { id: 'wp-1', poiId: 'tower-lookout-landing', namePt: 'Torre de Lookout Landing', layer: 'surface', coords: { x: -293, y: 137, z: 25 } },
      { id: 'wp-2', poiId: 'tower-lindors-brow', namePt: 'Torre de Lindor’s Brow', layer: 'surface', coords: { x: -1901, y: 1243, z: 297 } },
      { id: 'wp-3', poiId: 'settlement-rito-village', namePt: 'Vila dos Arás (Rito Village)', layer: 'surface', coords: { x: -3640, y: 1810, z: 170 } },
    ],
    recentHistory: [],
  };
}

export function loadPersistedState(): {
  profiles: PlayerProfile[];
  activeProfileId: string;
  spoilers: SpoilerSettings;
  overlay: OverlaySettings;
} {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      const def = createDefaultProfile();
      return {
        profiles: [def],
        activeProfileId: def.id,
        spoilers: DEFAULT_SPOILER_SETTINGS,
        overlay: DEFAULT_OVERLAY_SETTINGS,
      };
    }

    const rawProfiles = localStorage.getItem(STORAGE_KEYS.profiles);
    const profiles: PlayerProfile[] = rawProfiles ? JSON.parse(rawProfiles) : [createDefaultProfile()];
    const validProfiles = Array.isArray(profiles) && profiles.length > 0 ? profiles : [createDefaultProfile()];
    const savedActive = localStorage.getItem(STORAGE_KEYS.activeProfileId);
    const activeProfileId = validProfiles.some((p) => p.id === savedActive)
      ? (savedActive as string)
      : validProfiles[0].id;

    const rawSpoilers = localStorage.getItem(STORAGE_KEYS.spoilers);
    const spoilers: SpoilerSettings = rawSpoilers
      ? { ...DEFAULT_SPOILER_SETTINGS, ...JSON.parse(rawSpoilers) }
      : DEFAULT_SPOILER_SETTINGS;

    const rawOverlay = localStorage.getItem(STORAGE_KEYS.overlay);
    const overlay: OverlaySettings = rawOverlay
      ? { ...DEFAULT_OVERLAY_SETTINGS, ...JSON.parse(rawOverlay) }
      : DEFAULT_OVERLAY_SETTINGS;

    return { profiles: validProfiles, activeProfileId, spoilers, overlay };
  } catch {
    const def = createDefaultProfile();
    return {
      profiles: [def],
      activeProfileId: def.id,
      spoilers: DEFAULT_SPOILER_SETTINGS,
      overlay: DEFAULT_OVERLAY_SETTINGS,
    };
  }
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
