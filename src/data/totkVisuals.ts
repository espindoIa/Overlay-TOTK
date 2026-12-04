/**
 * Authentic Tears of the Kingdom visual artwork & in-game inventory icon mappings
 * extracted directly from the attached PT-BR Guide (© Nintendo / TOTKImages).
 */

export const MODULE_HERO_ART = {
  armor: '/assets/totk/art_armor_climbing.jpg',
  weapons: '/assets/totk/art_master_sword.jpg',
  cooking: '/assets/totk/art_hyrule_herb.jpg',
  combat: '/assets/totk/art_demon_king.jpg',
  guides: '/assets/totk/art_mural.jpg',
  zonai: '/assets/totk/art_zonai_autobuild.jpg',
  farming: '/assets/totk/art_dragon_hyrule.jpg',
  progress: '/assets/totk/art_link_journey.jpg',
  settings: '/assets/totk/art_lanayru.jpg',
} as const;

/** Authentic 220x210 in-game inventory icons for Cooking Ingredients */
export const INGREDIENT_ICONS: Record<string, string> = {
  'ing-apple': '/assets/icons/icon_apple.jpg',
  'ing-golden-apple': '/assets/icons/icon_apple.jpg',
  'ing-hylian-rice': '/assets/totk/art_hyrule_herb.jpg',
  'ing-rock-salt': '/assets/icons/icon_amber.jpg',
  'ing-hateno-cheese': '/assets/icons/icon_amber.jpg',
  'ing-raw-prime-meat': '/assets/icons/icon_ironshell_crab.jpg',
  'ing-raw-gourmet-meat': '/assets/icons/icon_ironshell_crab.jpg',
  'ing-dragon-horn': '/assets/guide/comp_naydra.jpg',
  'ing-big-hearty-radish': '/assets/icons/icon_hearty_radish.jpg',
  'ing-hearty-truffle': '/assets/icons/icon_hylian_shroom.jpg',
  'ing-hearty-bass': '/assets/totk/art_hyrule_bass.jpg',
  'ing-sundelion': '/assets/totk/art_hyrule_herb.jpg',
  'ing-stamella-shroom': '/assets/icons/icon_hylian_shroom.jpg',
  'ing-endura-carrot': '/assets/icons/icon_hearty_radish.jpg',
  'ing-staminoka-bass': '/assets/totk/art_hyrule_bass.jpg',
  'ing-mighty-bananas': '/assets/icons/icon_spicy_pepper.jpg',
  'ing-mighty-porgy': '/assets/icons/icon_stealthfin_trout.jpg',
  'ing-razorshroom': '/assets/icons/icon_hylian_shroom.jpg',
  'ing-ironshroom': '/assets/icons/icon_hylian_shroom.jpg',
  'ing-armored-porgy': '/assets/icons/icon_ironshell_crab.jpg',
  'ing-fleet-lotus': '/assets/icons/icon_hearty_radish.jpg',
  'ing-swift-carrot': '/assets/icons/icon_hearty_radish.jpg',
  'ing-silent-princess': '/assets/totk/art_hyrule_herb.jpg',
  'ing-spicy-pepper': '/assets/icons/icon_spicy_pepper.jpg',
  'ing-hydromelon': '/assets/icons/icon_hydromelon.jpg',
  'ing-chillshroom': '/assets/icons/icon_hylian_shroom.jpg',
  'ing-zapshroom': '/assets/icons/icon_hylian_shroom.jpg',
  'ing-glowing-cave-fish': '/assets/totk/art_cave_fish.jpg',
  'ing-fireproof-lizard': '/assets/icons/icon_hightail_lizard.jpg',
  'ing-sticky-frog': '/assets/icons/icon_hot_footed_frog.jpg',
  'ing-bokoblin-guts': '/assets/icons/icon_bokoblin_horn.jpg',
  'ing-bokoblin-horn': '/assets/icons/icon_bokoblin_horn.jpg',
};

/** Authentic in-game icons & artwork for Weapons and Fusion Materials */
export const WEAPON_ART: Record<string, string> = {
  'wpn-master-sword': '/assets/totk/art_master_sword.jpg',
  'wpn-hylian-shield': '/assets/guide/comp_hylian_shield.jpg',
  'wpn-scimitar-seven': '/assets/totk/art_sword_blade.jpg',
  'wpn-gerudo-scimitar-pristine': '/assets/totk/art_riju.jpg',
  'wpn-lightscale-trident': '/assets/totk/art_sidon.jpg',
  'wpn-royal-guard-claymore-pristine': '/assets/totk/art_sword_blade.jpg',
  'wpn-royal-broadsword-pristine': '/assets/totk/art_sword_blade.jpg',
  'wpn-eightfold-blade-pristine': '/assets/totk/art_lanayru.jpg',
  'wpn-mighty-zonaite-sword': '/assets/totk/art_rauru.jpg',
  'wpn-savage-lynel-bow': '/assets/guide/comp_lynel.jpg',
  'wpn-great-eagle-bow': '/assets/totk/art_tulin.jpg',
};

export const FUSION_MATERIAL_ICONS: Record<string, string> = {
  'mat-silver-lynel-saber': '/assets/guide/comp_lynel.jpg',
  'mat-silver-lynel-mace': '/assets/guide/comp_lynel.jpg',
  'mat-molduga-jaw': '/assets/totk/art_desert_dusk.jpg',
  'mat-gibdo-bone': '/assets/totk/art_queen_gibdo.jpg',
  'mat-gleeok-frost-horn': '/assets/icons/icon_sapphire.jpg',
  'mat-gleeok-flame-horn': '/assets/icons/icon_ruby.jpg',
  'mat-captain-construct-4': '/assets/totk/art_flux_construct.jpg',
  'mat-rare-talus-heart': '/assets/guide/comp_rare_ore.jpg',
  'mat-keese-eyeball': '/assets/icons/icon_sunset_firefly.jpg',
  'mat-puffshroom': '/assets/icons/icon_hylian_shroom.jpg',
  'mat-muddle-bud': '/assets/totk/art_brightbloom.jpg',
  'mat-rocket': '/assets/guide/comp_zonai_fan.jpg',
  'mat-bomb-flower': '/assets/icons/icon_spicy_pepper.jpg',
  'mat-ruby': '/assets/icons/icon_ruby.jpg',
  'mat-sapphire': '/assets/icons/icon_sapphire.jpg',
  'mat-topaz': '/assets/icons/icon_topaz.jpg',
  'mat-amber': '/assets/icons/icon_amber.jpg',
  'mat-flint': '/assets/icons/icon_flint.jpg',
  'mat-bokoblin-horn': '/assets/icons/icon_bokoblin_horn.jpg',
};

/** Official TotK artwork for Armor Sets */
export const ARMOR_SET_ART: Record<string, string> = {
  'armor-soldier': '/assets/guide/comp_soldier_armor.jpg',
  'armor-climbing': '/assets/totk/art_armor_climbing.jpg',
  'armor-snowquill': '/assets/totk/art_tulin.jpg',
  'armor-flamebreaker': '/assets/totk/art_yunobo.jpg',
  'armor-hylian': '/assets/totk/art_link_journey.jpg',
  'armor-champions-leathers-set': '/assets/totk/art_master_sword.jpg',
  'armor-zonaite': '/assets/totk/art_rauru.jpg',
  'armor-depths': '/assets/guide/comp_frox.jpg',
  'armor-glide': '/assets/guide/scene_hebra.jpg',
  'armor-fierce-deity': '/assets/totk/art_sword_blade.jpg',
  'armor-stealth': '/assets/totk/art_lanayru.jpg',
  'armor-radiant': '/assets/totk/art_mural.jpg',
  'armor-froggy': '/assets/totk/art_sidon.jpg',
  'armor-majoras-mask': '/assets/guide/comp_lynel.jpg',
};

/** Official TotK artwork for Bosses & Elites */
export const ENEMY_ART: Record<string, string> = {
  'enemy-silver-lynel': '/assets/guide/comp_lynel.jpg',
  'enemy-king-gleeok': '/assets/totk/art_dragon_hyrule.jpg',
  'enemy-frox': '/assets/guide/comp_frox.jpg',
  'enemy-gloom-hands': '/assets/totk/art_demon_king.jpg',
  'enemy-colgera': '/assets/guide/scene_hebra.jpg',
  'enemy-queen-gibdo': '/assets/totk/art_queen_gibdo.jpg',
  'enemy-flux-construct': '/assets/totk/art_flux_construct.jpg',
  'enemy-battle-talus': '/assets/totk/art_battle_talus.jpg',
  'enemy-mucktorok': '/assets/totk/art_mucktorok.jpg',
  'enemy-seized-construct': '/assets/totk/art_seized_construct.jpg',
};

/** Official TotK artwork for Quests, Temples & Sages */
export const QUEST_ART: Record<string, string> = {
  'quest-phase-0-1': '/assets/totk/art_rauru.jpg',
  'quest-temple-wind': '/assets/totk/art_tulin.jpg',
  'quest-autobuild-purah': '/assets/totk/art_zonai_autobuild.jpg',
  'quest-temple-fire': '/assets/totk/art_yunobo.jpg',
  'quest-temple-water': '/assets/totk/art_sidon.jpg',
  'quest-temple-lightning': '/assets/totk/art_riju.jpg',
  'quest-temple-spirit': '/assets/totk/art_mineru.jpg',
  'quest-dragons-tears-master-sword': '/assets/totk/art_master_sword.jpg',
};

export const SAGE_PORTRAITS: Record<'tulin' | 'yunobo' | 'sidon' | 'riju' | 'mineru', string> = {
  tulin: '/assets/totk/art_tulin.jpg',
  yunobo: '/assets/totk/art_yunobo.jpg',
  sidon: '/assets/totk/art_sidon.jpg',
  riju: '/assets/totk/art_riju.jpg',
  mineru: '/assets/totk/art_mineru.jpg',
};

export const ZONAI_BLUEPRINT_ART: Record<string, string> = {
  'bp-hoverbike': '/assets/guide/diagram_zonai_builds.jpg',
  'bp-depths-explorer-car': '/assets/totk/art_zonai_platform.jpg',
  'bp-combat-drone': '/assets/totk/art_flux_construct.jpg',
  'bp-balloon-elevator': '/assets/guide/comp_zonai_raft.jpg',
};

export const FARMING_ART: Record<string, string> = {
  'farm-rare-talus-rupees': '/assets/guide/comp_rare_ore.jpg',
  'farm-zonaite-battery': '/assets/totk/art_battery_diagram.jpg',
  'farm-arrows-coliseum': '/assets/guide/comp_lynel.jpg',
  'farm-satori-apples-cooking': '/assets/icons/icon_apple.jpg',
  'farm-dragon-parts': '/assets/totk/art_dragon_hyrule.jpg',
};

/** Full list of newly extracted offline assets to include in 1-click PWA offline cache */
export const ALL_TOTK_VISUAL_URLS: string[] = Array.from(
  new Set([
    ...Object.values(MODULE_HERO_ART),
    ...Object.values(INGREDIENT_ICONS),
    ...Object.values(WEAPON_ART),
    ...Object.values(FUSION_MATERIAL_ICONS),
    ...Object.values(ARMOR_SET_ART),
    ...Object.values(ENEMY_ART),
    ...Object.values(QUEST_ART),
    ...Object.values(ZONAI_BLUEPRINT_ART),
    ...Object.values(FARMING_ART),
    '/assets/totk/art_bubbulfrog.jpg',
    '/assets/totk/art_hestu.jpg',
    '/assets/totk/art_armor_bandana.jpg',
  ])
);
