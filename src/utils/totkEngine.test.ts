import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hyruleToNormalized,
  normalizedToHyrule,
  simulateCooking,
  calculateFusion,
  computeArmorUpgradePlan,
  searchKnowledgeBase,
  generateContextualRecommendations,
  calculateCompletionMetrics,
  validateKnowledgeBase,
} from './totkEngine';
import { ARMOR_SETS } from '../data/armor';
import { WEAPONS_CATALOG, FUSION_MATERIALS } from '../data/weaponsAndFusion';
import { ALL_MAP_POIS } from '../data/worldPois';
import { createDefaultProfile, DEFAULT_SPOILER_SETTINGS } from './storage';
import {
  computeVisibleTiles,
  selectTileZoomLevel,
  TileLruCache,
} from './tiledMapEngine';

test('knowledge base passes all automated integrity checks with 152 shrines and 120 mirrored lightroots', () => {
  const report = validateKnowledgeBase();
  assert.equal(report.passed, true, `Validation failed: ${JSON.stringify(report)}`);
  assert.equal(report.duplicateIds.length, 0);
  assert.equal(report.outOfBoundsCoords.length, 0);
  assert.equal(report.brokenMirrorLinks.length, 0);

  const shrines = ALL_MAP_POIS.filter((p) => p.category === 'shrine');
  const lightroots = ALL_MAP_POIS.filter((p) => p.category === 'lightroot');
  const towers = ALL_MAP_POIS.filter((p) => p.category === 'tower');
  assert.equal(shrines.length, 152);
  assert.equal(lightroots.length, 120);
  assert.equal(towers.length, 15);
});

test('cartographic projection round-trips Hyrule coordinates accurately', () => {
  const { nx, ny } = hyruleToNormalized(0, 0);
  assert.equal(nx, 0.5);
  assert.equal(ny, 0.5);

  const corner = hyruleToNormalized(-5000, 4000);
  assert.equal(corner.nx, 0);
  assert.equal(corner.ny, 0);

  const rt = normalizedToHyrule(0.32, 0.71);
  const back = hyruleToNormalized(rt.x, rt.y);
  assert.ok(Math.abs(back.nx - 0.32) < 0.001);
  assert.ok(Math.abs(back.ny - 0.71) < 0.001);
});

test('cooking engine computes Attack Up Lv.3, effect cancellation, Dragon Horn 30m, and Dubious Food correctly', () => {
  // 4 Mighty Bananas (8 potency >= 7 -> Lv.3) + 1 Golden Apple (guaranteed critical +5m)
  const mighty = simulateCooking([
    'ing-mighty-bananas',
    'ing-mighty-bananas',
    'ing-mighty-bananas',
    'ing-mighty-bananas',
    'ing-golden-apple',
  ]);
  assert.equal(mighty.valid, true);
  assert.equal(mighty.effect, 'mighty');
  assert.equal(mighty.effectTier, 3);
  assert.equal(mighty.guaranteedCritical, true);
  assert.equal(mighty.durationSec, 550); // 4*50 + 50 + 300 crit

  // Conflicting effects cancel out
  const cancelled = simulateCooking(['ing-spicy-pepper', 'ing-hydromelon']);
  assert.equal(cancelled.effectsCancelled, true);
  assert.equal(cancelled.effect, 'none');

  // Dragon Horn sets 30:00 duration
  const dragon = simulateCooking(['ing-mighty-bananas', 'ing-mighty-bananas', 'ing-mighty-bananas', 'ing-mighty-bananas', 'ing-dragon-horn']);
  assert.equal(dragon.durationSec, 1800);
  assert.equal(dragon.durationFormatted, '30:00');

  // Elixir requires critter + monster part; food + monster part = Dubious Food
  const elixir = simulateCooking(['ing-fireproof-lizard', 'ing-fireproof-lizard', 'ing-bokoblin-guts']);
  assert.equal(elixir.isElixir, true);
  assert.equal(elixir.isDubious, false);
  assert.equal(elixir.effect, 'fireproof');

  const dubious = simulateCooking(['ing-apple', 'ing-bokoblin-horn']);
  assert.equal(dubious.isDubious, true);
});

test('fusion calculator applies Strong Fusion (2x), Breaking Point (4x) + Bone Proficiency (1.8x) + Attack Lv.3 (1.5x)', () => {
  const scimitar = WEAPONS_CATALOG.find((w) => w.id === 'wpn-scimitar-seven')!;
  const saberHorn = FUSION_MATERIALS.find((m) => m.id === 'mat-silver-lynel-saber')!;

  const res = calculateFusion(scimitar, saberHorn, {
    isWet: false,
    isLowDurability: false,
    isLastHit: false,
    isFlurryRush: false,
    isSneakstrike: false,
    hasBoneProficiency: false,
    attackUpLevel: 0,
  });
  // 28 base + (55 * 2 Strong Fusion) = 138
  assert.equal(res.displayedAttack, 138);
  assert.equal(res.trueDamagePerHit, 138);
  assert.equal(res.finalDurability, 85);

  const claymore = WEAPONS_CATALOG.find((w) => w.id === 'wpn-royal-guard-claymore-pristine')!;
  const molduga = FUSION_MATERIALS.find((m) => m.id === 'mat-molduga-jaw')!;
  const backscratcher = calculateFusion(claymore, molduga, {
    isWet: false,
    isLowDurability: true,
    isLastHit: true,
    isFlurryRush: false,
    isSneakstrike: false,
    hasBoneProficiency: true,
    attackUpLevel: 3,
  });
  // (39 + 32) * 4 (last hit) * 1.05 (2H) * 1.8 (Bone) * 1.5 (Atk3) = 805
  assert.ok(backscratcher.trueDamagePerHit >= 800, `Expected >= 800, got ${backscratcher.trueDamagePerHit}`);
});

test('armor upgrade planner deducts owned inventory accurately', () => {
  const hylian = ARMOR_SETS.find((s) => s.id === 'armor-hylian')!;
  const plan = computeArmorUpgradePlan(
    hylian,
    { 'hylian-hood': 2, 'hylian-tunic': 2, 'hylian-trousers': 2 },
    { 'mat-amber': 40 }
  );
  // 3 pieces * (20 + 30) amber needed for 3* and 4* = 150 amber total, minus 40 owned = 110 missing
  const amberRow = plan.missingMaterials.find((m) => m.itemId === 'mat-amber')!;
  assert.equal(amberRow.required, 150);
  assert.equal(amberRow.missing, 110);
  assert.equal(plan.currentTotalDefense, 24);
});

test('universal bilingual search resolves intent queries in PT-BR and EN', () => {
  const cold = searchKnowledgeBase('armadura de frio', DEFAULT_SPOILER_SETTINGS);
  assert.ok(cold.some((r) => r.targetId === 'armor-snowquill'));

  const atk = searchKnowledgeBase('receita de ataque nivel 3', DEFAULT_SPOILER_SETTINGS);
  assert.ok(atk.some((r) => r.module === 'cooking'));

  const lynel = searchKnowledgeBase('como derrotar um Lynel', DEFAULT_SPOILER_SETTINGS);
  assert.ok(lynel.some((r) => r.targetId === 'enemy-silver-lynel'));
});

test('contextual assistant and completion metrics respond to player progress', () => {
  const profile = createDefaultProfile('Teste');
  const recs = generateContextualRecommendations(profile);
  assert.ok(recs.length > 0);
  assert.ok(recs.some((r) => r.id === 'rec-tulin'));

  profile.shrineStatuses = {};
  profile.completedPoiIds = ['shrine-001', 'shrine-002', 'lightroot-001', 'tower-lookout-landing'];
  const metrics = calculateCompletionMetrics(profile);
  assert.equal(metrics.shrinesDone, 2);
  assert.equal(metrics.lightrootsDone, 1);
  assert.equal(metrics.towersDone, 1);
  assert.ok(metrics.extendedCompletionPercent > metrics.officialMapPercent);
});

test('tiled map engine selects LOD, performs frustum culling, and enforces LRU capacity', () => {
  assert.equal(selectTileZoomLevel(500, 1), 0);
  assert.equal(selectTileZoomLevel(1000, 1), 1);
  assert.equal(selectTileZoomLevel(1800, 1), 2);

  // Frustum culling at z=2 (4x4 = 16 tiles total) should only return tiles overlapping the viewport
  const { z, tiles } = computeVisibleTiles({
    layer: 'surface',
    originX: -1200,
    originY: -900,
    mapW: 2400,
    mapH: 1920,
    viewportW: 800,
    viewportH: 600,
    dpr: 1,
  });
  assert.equal(z, 2);
  assert.ok(tiles.length > 0 && tiles.length < 16, `Expected culled subset, got ${tiles.length}`);
  assert.ok(tiles.every((t) => t.url.startsWith('/assets/tiles/surface/2/')));

  // LRU cache evicts least recently used key when full
  const cache = new TileLruCache<string>(8);
  for (let i = 0; i < 8; i++) cache.set(`k${i}`, `v${i}`);
  // Refresh k0 so k1 becomes the oldest
  assert.equal(cache.get('k0'), 'v0');
  cache.set('k8', 'v8');
  assert.equal(cache.size(), 8);
  assert.equal(cache.has('k0'), true);
  assert.equal(cache.has('k1'), false);
  assert.equal(cache.has('k8'), true);
});


test('treasure and equipment atlas supports bilingual names, exact coordinates and missing altitude', async () => {
  const { EQUIPMENT_MAP_POIS, equipmentSites } = await import('../data/equipmentMap');
  const { formatPoiCoords, matchesLocationQuery } = await import('./totkEngine');
  assert.equal(EQUIPMENT_MAP_POIS.length, 3374);
  assert.equal(EQUIPMENT_MAP_POIS.filter(p => p.acquisition === 'chest').length, 1286);
  assert.equal(EQUIPMENT_MAP_POIS.filter(p => p.category === 'armor').length, 82);
  assert.equal(new Set(EQUIPMENT_MAP_POIS.map(p => p.id)).size, EQUIPMENT_MAP_POIS.length);
  const shield = equipmentSites('Hylian Shield', 'weapon')[0];
  assert.equal(formatPoiCoords(shield), '-0153, 1157, 0038');
  assert(matchesLocationQuery(shield, 'bau escudo hyliano'));
  assert(searchKnowledgeBase('-0153 1157 0038', DEFAULT_SPOILER_SETTINGS).some(r => r.targetId === shield.id));
  const armor = equipmentSites('Climber’s Bandanna', 'armor')[0];
  assert.equal(armor?.layer, 'surface');
  const incomplete = EQUIPMENT_MAP_POIS.find(p => p.altitudeKnown === false)!;
  assert.equal(formatPoiCoords(incomplete).split(',').length, 2);
});

test('backup parser repairs partial records and keeps native click-through disabled at startup', async () => {
  const { normalizeSavedState } = await import('./storage');
  const saved = normalizeSavedState({
    profiles: [null, { id: 'valid', name: 'Aventura', inventory: { apple: 3, broken: 'invalid' } }, { id: 'valid' }],
    activeProfileId: 'missing', spoilers: { level: 5, maskedTopics: null },
    overlay: { viewMode: 'hidden', clickThroughPreview: true },
  });
  assert.equal(saved?.activeProfileId, 'valid');
  assert.deepEqual(saved?.profiles[0].inventory, { apple: 3 });
  assert.equal(saved?.overlay.viewMode, 'expanded');
  assert.equal(saved?.overlay.clickThroughPreview, false);
  assert.equal(saved?.spoilers.maskedTopics.secrets, true);
  assert.equal(normalizeSavedState({ profiles: [null] }), null);
});
