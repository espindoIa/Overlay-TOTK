import { CookingEffectId, CookingIngredient, CuratedRecipe } from '../types/totk';

export const COOKING_EFFECT_META: Record<
  CookingEffectId,
  {
    labelPt: string;
    labelEn: string;
    maxTier: 1 | 2 | 3;
    tierThresholds: [number, number, number]; // points needed for Lv1, Lv2, Lv3
    description: string;
    color: string;
  }
> = {
  none: { labelPt: 'Cura Pura', labelEn: 'Healing', maxTier: 1, tierThresholds: [1, 99, 99], description: 'Recupera corações vermelhos sem efeito temporário.', color: '#ef4444' },
  hearty: { labelPt: 'Vigoroso (Cura Total + Corações Extras)', labelEn: 'Hearty', maxTier: 1, tierThresholds: [1, 99, 99], description: 'Cura TODOS os corações vermelhos + adiciona corações amarelos temporários.', color: '#facc15' },
  energizing: { labelPt: 'Energizante (Recupera Vigor)', labelEn: 'Energizing', maxTier: 1, tierThresholds: [1, 99, 99], description: 'Recupera imediatamente parte ou toda a roda verde de vigor.', color: '#4ade80' },
  enduring: { labelPt: 'Resistente (Vigor Total + Vigor Extra)', labelEn: 'Enduring', maxTier: 1, tierThresholds: [1, 99, 99], description: 'Enche o vigor completamente e adiciona uma roda amarela extra.', color: '#eab308' },
  mighty: { labelPt: 'Poderoso (Ataque +20% / +30% / +50%)', labelEn: 'Mighty', maxTier: 3, tierThresholds: [1, 5, 7], description: 'Aumenta todo dano causado por armas e arcos (Lv.3 = +50%).', color: '#f97316' },
  tough: { labelPt: 'Robusto (Defesa +4 / +12 / +24)', labelEn: 'Tough', maxTier: 3, tierThresholds: [1, 5, 7], description: 'Aumenta a defesa total como se vestisse armadura extra.', color: '#94a3b8' },
  hasty: { labelPt: 'Veloz (Velocidade de Corrida/Nado/Escalada)', labelEn: 'Hasty', maxTier: 3, tierThresholds: [1, 5, 7], description: 'Acelera deslocamento a pé, escalando e nadando.', color: '#38bdf8' },
  sneaky: { labelPt: 'Furtivo (Silêncio)', labelEn: 'Sneaky', maxTier: 3, tierThresholds: [1, 6, 9], description: 'Reduz ruído dos passos para capturar insetos e fazer Golpes Furtivos.', color: '#a78bfa' },
  spicy: { labelPt: 'Picante (Resistência ao Frio)', labelEn: 'Spicy', maxTier: 2, tierThresholds: [1, 6, 99], description: 'Protege contra temperaturas congelantes (Hebra, Monte Lanayru, noite Gerudo).', color: '#fb7185' },
  chilly: { labelPt: 'Refrescante (Resistência ao Calor)', labelEn: 'Chilly', maxTier: 2, tierThresholds: [1, 6, 99], description: 'Protege contra calor do Deserto Gerudo durante o dia.', color: '#60a5fa' },
  fireproof: { labelPt: 'Antichamas (Proteção Vulcânica)', labelEn: 'Fireproof', maxTier: 2, tierThresholds: [1, 7, 99], description: 'Impede que Link pegue fogo nas cavernas de Eldin e Templo do Fogo.', color: '#fb923c' },
  electro: { labelPt: 'Isolante (Resistência Elétrica)', labelEn: 'Electro', maxTier: 3, tierThresholds: [1, 4, 6], description: 'Reduz dano elétrico de ataques e inimigos elétricos.', color: '#fde047' },
  sticky: { labelPt: 'Aderente (Antideslizante na Chuva)', labelEn: 'Sticky', maxTier: 3, tierThresholds: [1, 5, 7], description: 'Permite escalar superfícies molhadas com muito menos escorregões.', color: '#2dd4bf' },
  sunny: { labelPt: 'Solar (Cura Corações de Gloom)', labelEn: 'Sunny', maxTier: 1, tierThresholds: [1, 99, 99], description: 'Restaura corações quebrados pelo miasma (Gloom) nas Profundezas (+3 por Sundelion).', color: '#fcd34d' },
  bright: { labelPt: 'Luminoso (Brilho no Escuro)', labelEn: 'Bright', maxTier: 3, tierThresholds: [1, 5, 7], description: 'Faz Link emitir aura luminosa ao redor nas Profundezas e cavernas.', color: '#a3e635' },
};

export const COOKING_INGREDIENTS: CookingIngredient[] = [
  // Neutral / Enhancers
  { id: 'ing-apple', namePt: 'Maçã', nameEn: 'Apple', kind: 'food', hearts: 1, effect: 'none', potency: 0, durationSec: 30, sellPrice: 3, locations: [{ label: 'Pomar do Monte Satori (130+)', region: 'Cerros de Hyrule', layer: 'surface', coords: { x: -2140, y: -330, z: 265 } }] },
  { id: 'ing-golden-apple', namePt: 'Maçã Dourada', nameEn: 'Golden Apple', kind: 'food', hearts: 3, effect: 'none', potency: 0, durationSec: 50, sellPrice: 8, critChanceBonus: 100, locations: [{ label: 'Pomar do Monte Satori (~10 por coleta)', region: 'Cerros de Hyrule', layer: 'surface', coords: { x: -2140, y: -330, z: 265 } }] },
  { id: 'ing-hylian-rice', namePt: 'Arroz Hyliano', nameEn: 'Hylian Rice', kind: 'seasoning', hearts: 1, effect: 'none', potency: 0, durationSec: 60, sellPrice: 3, locations: [{ label: 'Lojas (Lookout Landing, Hateno) ou cortar grama', region: 'Hyrule Central', layer: 'surface', coords: { x: -254, y: 120, z: 19 } }] },
  { id: 'ing-rock-salt', namePt: 'Sal-Gema', nameEn: 'Rock Salt', kind: 'seasoning', hearts: 0, effect: 'none', potency: 0, durationSec: 60, sellPrice: 2, locations: [{ label: 'Veios de minério por toda Hyrule', region: 'Eldin e Akkala', layer: 'surface', coords: { x: 1650, y: 2445, z: 380 } }] },
  { id: 'ing-hateno-cheese', namePt: 'Queijo de Hateno', nameEn: 'Hateno Cheese', kind: 'seasoning', hearts: 1.5, effect: 'none', potency: 0, durationSec: 80, sellPrice: 5, locations: [{ label: 'Fazenda de Hateno (após missão)', region: 'Necluda Leste e Monte Lanayru', layer: 'surface', coords: { x: 3560, y: -2140, z: 120 } }] },
  { id: 'ing-raw-prime-meat', namePt: 'Carne Nobre Crua', nameEn: 'Raw Prime Meat', kind: 'food', hearts: 1.5, effect: 'none', potency: 0, durationSec: 30, sellPrice: 15, locations: [{ label: 'Lobos e ursos em Hebra / Hyrule Field', region: 'Hebra e Tabantha', layer: 'surface', coords: { x: -2318, y: 3066, z: 443 } }] },
  { id: 'ing-raw-gourmet-meat', namePt: 'Carne Gourmet Crua', nameEn: 'Raw Gourmet Meat', kind: 'food', hearts: 3, effect: 'none', potency: 0, durationSec: 30, sellPrice: 35, locations: [{ label: 'Alces e ursos nas planícies geladas de Hebra (ótimo para vender 5× assadas = 315 rupias)', region: 'Hebra e Tabantha', layer: 'surface', coords: { x: -1650, y: 2700, z: 260 } }] },
  { id: 'ing-dragon-horn', namePt: 'Chifre de Dragão (30 min!)', nameEn: 'Dragon Horn Shard', kind: 'dragon_part', hearts: 3.75, effect: 'none', potency: 0, durationSec: 1800, sellPrice: 300, critChanceBonus: 100, preserveForUpgrade: 'Fierce Deity 4★ e Champion’s Leathers 4★ exigem Chifres de Dragão', locations: [{ label: 'Dinraal, Naydra, Farosh ou Dragão da Luz (1 peça a cada 10 min reais)', region: 'Necluda Leste e Monte Lanayru', layer: 'sky', coords: { x: 3846, y: -1306, z: 650 } }], image: '/assets/guide/comp_naydra.jpg' },

  // Hearty
  { id: 'ing-big-hearty-radish', namePt: 'Rabanete Vigoroso Grande', nameEn: 'Big Hearty Radish', kind: 'food', hearts: 4, effect: 'hearty', potency: 5, durationSec: 0, sellPrice: 15, locations: [{ label: 'Ilhas do Céu (Lanayru / Hebra) e horta de Uma em Hateno', region: 'Necluda Leste e Monte Lanayru', layer: 'sky', coords: { x: 3320, y: 660, z: 1550 } }] },
  { id: 'ing-hearty-truffle', namePt: 'Trufa Vigorosa', nameEn: 'Hearty Truffle', kind: 'food', hearts: 2, effect: 'hearty', potency: 1, durationSec: 0, sellPrice: 6, locations: [{ label: 'Interior de cavernas por toda Hyrule', region: 'Hyrule Central', layer: 'surface', coords: { x: 1344, y: -1170, z: 140 } }] },
  { id: 'ing-hearty-bass', namePt: 'Robalo Vigoroso', nameEn: 'Hearty Bass', kind: 'food', hearts: 2, effect: 'hearty', potency: 2, durationSec: 0, sellPrice: 18, locations: [{ label: 'Lagos nas Ilhas do Céu (ex.: Lightcast Island)', region: 'Cerros de Hyrule', layer: 'sky', coords: { x: -3460, y: 920, z: 1350 } }] },

  // Sunny (Gloom Recovery)
  { id: 'ing-sundelion', namePt: 'Flor-do-Sol (Sundelion)', nameEn: 'Sundelion', kind: 'food', hearts: 0, effect: 'sunny', potency: 3, durationSec: 0, sellPrice: 4, preserveForUpgrade: 'Necessário para Champion’s Leathers (45 total!) e Stealth Set 4★', locations: [{ label: 'Ilhas do Céu e ruínas caídas na superfície', region: 'Hyrule Central', layer: 'sky', coords: { x: 325, y: -1650, z: 1410 } }] },

  // Stamina
  { id: 'ing-stamella-shroom', namePt: 'Cogumelo de Vigor', nameEn: 'Stamella Shroom', kind: 'food', hearts: 0.5, effect: 'energizing', potency: 1, durationSec: 0, sellPrice: 5, locations: [{ label: 'Florestas de Hyrule Central e Monte Satori', region: 'Cerros de Hyrule', layer: 'surface', coords: { x: -2140, y: -330, z: 265 } }] },
  { id: 'ing-endura-carrot', namePt: 'Cenoura Resistente', nameEn: 'Endura Carrot', kind: 'food', hearts: 2, effect: 'enduring', potency: 4, durationSec: 0, sellPrice: 30, locations: [{ label: 'Ao redor das árvores de cerejeira (Satori Mountain) e fontes de fadas', region: 'Cerros de Hyrule', layer: 'surface', coords: { x: -2290, y: -350, z: 340 } }] },
  { id: 'ing-staminoka-bass', namePt: 'Robalo de Vigor', nameEn: 'Staminoka Bass', kind: 'food', hearts: 1, effect: 'energizing', potency: 4, durationSec: 0, sellPrice: 18, locations: [{ label: 'Rios de Hyrule Field e Lanayru', region: 'Lanayru', layer: 'surface', coords: { x: 2858, y: 582, z: 120 } }] },

  // Attack (Mighty)
  { id: 'ing-mighty-bananas', namePt: 'Bananas Poderosas', nameEn: 'Mighty Bananas', kind: 'food', hearts: 0.5, effect: 'mighty', potency: 2, durationSec: 50, sellPrice: 5, locations: [{ label: 'Selva de Faron (30+ por rota) e esconderijos Yiga', region: 'Faron e Lago Hylia', layer: 'surface', coords: { x: 1410, y: -3460, z: 75 } }] },
  { id: 'ing-mighty-porgy', namePt: 'Pargo Poderoso', nameEn: 'Mighty Porgy', kind: 'food', hearts: 1, effect: 'mighty', potency: 3, durationSec: 50, sellPrice: 10, locations: [{ label: 'Costa de Lurelin (use barco elétrico ou jangada)', region: 'Necluda Leste e Monte Lanayru', layer: 'surface', coords: { x: 2950, y: -3500, z: 0 } }] },
  { id: 'ing-razorshroom', namePt: 'Cogumelo Lâmina', nameEn: 'Razorshroom', kind: 'food', hearts: 0.5, effect: 'mighty', potency: 2, durationSec: 50, sellPrice: 5, locations: [{ label: 'Grande Floresta de Hyrule e Akkala', region: 'Grande Floresta de Hyrule', layer: 'surface', coords: { x: 420, y: 2150, z: 150 } }] },

  // Defense (Tough)
  { id: 'ing-ironshroom', namePt: 'Cogumelo de Ferro', nameEn: 'Ironshroom', kind: 'food', hearts: 0.5, effect: 'tough', potency: 2, durationSec: 50, sellPrice: 5, locations: [{ label: 'Florestas de Necluda Oeste e Cerros de Hyrule', region: 'Necluda Oeste', layer: 'surface', coords: { x: 1830, y: -990, z: 115 } }] },
  { id: 'ing-armored-porgy', namePt: 'Pargo Blindado', nameEn: 'Armored Porgy', kind: 'food', hearts: 1, effect: 'tough', potency: 3, durationSec: 50, sellPrice: 10, locations: [{ label: 'Baía de Lurelin e costa leste', region: 'Necluda Leste e Monte Lanayru', layer: 'surface', coords: { x: 2950, y: -3500, z: 0 } }] },

  // Speed & Stealth
  { id: 'ing-fleet-lotus', namePt: 'Semente de Lótus Veloz', nameEn: 'Fleet-Lotus Seeds', kind: 'food', hearts: 0.5, effect: 'hasty', potency: 2, durationSec: 60, sellPrice: 5, locations: [{ label: 'Pântanos de Lanayru (lagoas rasas)', region: 'Lanayru', layer: 'surface', coords: { x: 1580, y: -350, z: 20 } }] },
  { id: 'ing-swift-carrot', namePt: 'Cenoura Veloz', nameEn: 'Swift Carrot', kind: 'food', hearts: 0.5, effect: 'hasty', potency: 1, durationSec: 60, sellPrice: 4, locations: [{ label: 'Loja de Kakariko Village', region: 'Necluda Oeste', layer: 'surface', coords: { x: 1830, y: -990, z: 115 } }] },
  { id: 'ing-silent-princess', namePt: 'Princesa Silenciosa', nameEn: 'Silent Princess', kind: 'food', hearts: 1, effect: 'sneaky', potency: 3, durationSec: 120, sellPrice: 10, preserveForUpgrade: 'Rara — guarde para Champion’s Leathers (21) e Stealth Set 4★!', locations: [{ label: 'Fontes das Grandes Fadas e Monte Satori', region: 'Cerros de Hyrule', layer: 'surface', coords: { x: -2290, y: -350, z: 340 } }] },

  // Climate & Environment
  { id: 'ing-spicy-pepper', namePt: 'Pimenta Picante', nameEn: 'Spicy Pepper', kind: 'food', hearts: 0.5, effect: 'spicy', potency: 1, durationSec: 150, sellPrice: 3, locations: [{ label: 'Ilha do Grande Céu e entradas de Hebra', region: 'Hebra e Tabantha', layer: 'surface', coords: { x: -3686, y: 2342, z: 233 } }] },
  { id: 'ing-hydromelon', namePt: 'Hidromelão', nameEn: 'Hydromelon', kind: 'food', hearts: 0.5, effect: 'chilly', potency: 1, durationSec: 150, sellPrice: 4, locations: [{ label: 'Deserto Gerudo e Kara Kara Bazaar', region: 'Gerudo', layer: 'surface', coords: { x: -3260, y: -2550, z: 30 } }], image: '/assets/guide/comp_hydromelon.jpg' },
  { id: 'ing-chillshroom', namePt: 'Cogumelo Gelado', nameEn: 'Chillshroom', kind: 'food', hearts: 0.5, effect: 'chilly', potency: 2, durationSec: 150, sellPrice: 4, locations: [{ label: 'Montanhas de Hebra e Monte Lanayru', region: 'Hebra e Tabantha', layer: 'surface', coords: { x: -2318, y: 3066, z: 443 } }] },
  { id: 'ing-zapshroom', namePt: 'Cogumelo Elétrico', nameEn: 'Zapshroom', kind: 'food', hearts: 0.5, effect: 'electro', potency: 2, durationSec: 150, sellPrice: 4, locations: [{ label: 'Gerudo Highlands e Faron', region: 'Gerudo', layer: 'surface', coords: { x: -2432, y: -2178, z: 307 } }] },
  { id: 'ing-glowing-cave-fish', namePt: 'Peixe Luminoso de Caverna', nameEn: 'Glowing Cave Fish', kind: 'food', hearts: 1, effect: 'bright', potency: 2, durationSec: 120, sellPrice: 6, locations: [{ label: 'Lagos internos de cavernas em toda Hyrule', region: 'Hyrule Central', layer: 'surface', coords: { x: 1344, y: -1170, z: 140 } }] },

  // Critters & Monster Parts (Elixirs)
  { id: 'ing-fireproof-lizard', namePt: 'Lagarto Antichamas', nameEn: 'Fireproof Lizard', kind: 'critter', hearts: 0, effect: 'fireproof', potency: 1, durationSec: 150, sellPrice: 5, preserveForUpgrade: 'Necessário para Flamebreaker Set 2★ (5 por peça)', locations: [{ label: 'Estrada para a Cidade Goron (use Conjunto Stealth)', region: 'Eldin e Akkala', layer: 'surface', coords: { x: 1637, y: 1183, z: 225 } }] },
  { id: 'ing-sticky-frog', namePt: 'Sapo Pegajoso', nameEn: 'Sticky Frog', kind: 'critter', hearts: 0, effect: 'sticky', potency: 2, durationSec: 150, sellPrice: 10, preserveForUpgrade: 'Necessário para Froggy Set 3★ e 4★', locations: [{ label: 'Paredes de cavernas e poços em Lanayru e Faron', region: 'Lanayru', layer: 'surface', coords: { x: 2858, y: 582, z: 180 } }] },
  { id: 'ing-bokoblin-guts', namePt: 'Entranhas de Bokoblin', nameEn: 'Bokoblin Guts', kind: 'monster_part', hearts: 0, effect: 'none', potency: 0, durationSec: 190, sellPrice: 20, preserveForUpgrade: 'Hylian Set 3★/4★ e Armadura de Soldado 1★', locations: [{ label: 'Bokoblins Azuis, Pretos e Prateados', region: 'Hyrule Central', layer: 'surface', coords: { x: -753, y: -1019, z: 64 } }] },
  { id: 'ing-bokoblin-horn', namePt: 'Chifre de Bokoblin', nameEn: 'Bokoblin Horn', kind: 'monster_part', hearts: 0, effect: 'none', potency: 0, durationSec: 70, sellPrice: 3, locations: [{ label: 'Qualquer acampamento de Bokoblins', region: 'Hyrule Central', layer: 'surface', coords: { x: -753, y: -1019, z: 64 } }] },
];

export const CURATED_RECIPES: CuratedRecipe[] = [
  {
    id: 'rec-mighty-lv3-bananas',
    namePt: 'Bananas Poderosas Nível 3 (+50% Dano)',
    nameEn: 'Mighty Simmered Fruit (Lv.3)',
    isElixir: false,
    effect: 'mighty',
    requiredIngredients: ['ing-mighty-bananas', 'ing-mighty-bananas', 'ing-mighty-bananas', 'ing-mighty-bananas', 'ing-golden-apple'],
    optionalNotes: 'Troque a Maçã Dourada por um Chifre de Dragão para estender para 30:00 minutos inteiros!',
    useCase: 'Chefes, Coliseu Flutuante (Lynels) e Gleeoks',
  },
  {
    id: 'rec-sunny-gloom-recovery',
    namePt: 'Prato Solar Anti-Gloom (+12 Corações Restaurados)',
    nameEn: 'Sunny Fried Wild Greens',
    isElixir: false,
    effect: 'sunny',
    requiredIngredients: ['ing-sundelion', 'ing-sundelion', 'ing-sundelion', 'ing-sundelion', 'ing-apple'],
    optionalNotes: 'Cada Sundelion limpa 3 corações quebrados pelo miasma; 4 limpam 12 corações de uma vez.',
    useCase: 'Profundezas, Gloom Hands, Phantom Ganon e Confronto Final',
  },
  {
    id: 'rec-hearty-one-ingredient',
    namePt: 'Cura Total Econômica (1 Único Ingrediente Hearty!)',
    nameEn: 'Hearty Fried Wild Greens (Single)',
    isElixir: false,
    effect: 'hearty',
    requiredIngredients: ['ing-hearty-truffle'],
    optionalNotes: 'Regra de ouro: cozinhar APENAS 1 ingrediente Hearty já cura 100% da sua vida + corações extras sem desperdiçar outros itens!',
    useCase: 'Cura total imediata em qualquer batalha',
  },
  {
    id: 'rec-endura-full-stamina',
    namePt: 'Cenoura Resistente (Vigor Total + Roda Amarela)',
    nameEn: 'Enduring Fried Wild Greens',
    isElixir: false,
    effect: 'enduring',
    requiredIngredients: ['ing-endura-carrot'],
    optionalNotes: 'Apenas 1 Endura Carrot recupera TODO o vigor e adiciona +2/5 de roda extra amarela (perfeito para escalar ou bullet-time).',
    useCase: 'Voos longos, escaladas extremas e bullet-time contra Gleeoks',
  },
  {
    id: 'rec-cold-lv2-quick',
    namePt: 'Refeição Picante para Frio Intenso (Hebra)',
    nameEn: 'Spicy Sauteed Peppers',
    isElixir: false,
    effect: 'spicy',
    requiredIngredients: ['ing-spicy-pepper', 'ing-spicy-pepper', 'ing-spicy-pepper', 'ing-spicy-pepper', 'ing-hylian-rice'],
    optionalNotes: 'Concede 11+ minutos de proteção térmica. Para frio Lv.2 use 1 peça de roupa + comida Lv.1.',
    useCase: 'Subida ao Templo do Vento e Monte Lanayru',
  },
  {
    id: 'rec-fireproof-elixir',
    namePt: 'Elixir Antichamas (Cavernas de Eldin)',
    nameEn: 'Fireproof Elixir',
    isElixir: true,
    effect: 'fireproof',
    requiredIngredients: ['ing-fireproof-lizard', 'ing-fireproof-lizard', 'ing-bokoblin-guts'],
    optionalNotes: 'Permite chegar à Cidade Goron e explorar cavernas vulcânicas antes de comprar a Armadura Antichamas.',
    useCase: 'Exploração inicial de Eldin e Templo do Fogo',
  },
  {
    id: 'rec-sticky-rain-elixir',
    namePt: 'Elixir Aderente (Escalar na Chuva)',
    nameEn: 'Sticky Elixir',
    isElixir: true,
    effect: 'sticky',
    requiredIngredients: ['ing-sticky-frog', 'ing-sticky-frog', 'ing-sticky-frog', 'ing-bokoblin-guts'],
    optionalNotes: 'Nível 2–3 reduz drasticamente escorregões enquanto você ainda não completou o Conjunto Sapo.',
    useCase: 'Faron, Lanayru e cavernas úmidas',
  },
  {
    id: 'rec-gourmet-meat-rupees',
    namePt: 'Espeto Gourmet de Lucro (315 Rupias)',
    nameEn: 'Gourmet Meat Skewer (Rupee Farm)',
    isElixir: false,
    effect: 'none',
    requiredIngredients: ['ing-raw-gourmet-meat', 'ing-raw-gourmet-meat', 'ing-raw-gourmet-meat', 'ing-raw-gourmet-meat', 'ing-raw-gourmet-meat'],
    optionalNotes: '5 Carnes Gourmet cozidas juntas vendem por ~315 rupias em qualquer loja (multiplicador 1.8× sobre ingredientes crus)!',
    useCase: 'Farming rápido de rupias caçando em Hebra',
  },
];
