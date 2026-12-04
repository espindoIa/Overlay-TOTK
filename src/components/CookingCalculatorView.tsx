import React, { useMemo, useState } from 'react';
import { AlertTriangle, Flame, MapPin, Plus, RotateCcw } from 'lucide-react';
import { COOKING_EFFECT_META, COOKING_INGREDIENTS, CURATED_RECIPES } from '../data/cooking';
import { INGREDIENT_ICONS, MODULE_HERO_ART } from '../data/totkVisuals';
import { CookingEffectId, Coordinates3D, MapLayer, PlayerProfile } from '../types/totk';
import { simulateCooking } from '../utils/totkEngine';
import { SafeImage } from './SafeImage';
import { HeartIcon, RupeeIcon, TotkModuleBanner } from './TotkIcons';

interface CookingCalculatorViewProps {
  profile: PlayerProfile;
  onUpdateProfile: (updater: (p: PlayerProfile) => PlayerProfile) => void;
  onJumpToMap: (coords: Coordinates3D, layer: MapLayer, label: string) => void;
}

export const CookingCalculatorView: React.FC<CookingCalculatorViewProps> = ({
  profile,
  onUpdateProfile,
  onJumpToMap,
}) => {
  const [potIds, setPotIds] = useState<string[]>([
    'ing-mighty-bananas',
    'ing-mighty-bananas',
    'ing-mighty-bananas',
    'ing-mighty-bananas',
    'ing-golden-apple',
  ]);
  const [bloodMoon, setBloodMoon] = useState<boolean>(false);
  const [effectFilter, setEffectFilter] = useState<CookingEffectId | 'all'>('all');
  const [onlyInInventory, setOnlyInInventory] = useState<boolean>(false);

  const sim = useMemo(() => simulateCooking(potIds, { bloodMoon }), [potIds, bloodMoon]);

  const filteredIngredients = useMemo(() => {
    return COOKING_INGREDIENTS.filter((ing) => {
      if (effectFilter !== 'all' && ing.effect !== effectFilter) return false;
      if (onlyInInventory && (profile.inventory[ing.id] ?? 0) <= 0) return false;
      return true;
    });
  }, [effectFilter, onlyInInventory, profile.inventory]);

  const addIngredient = (id: string) => {
    if (potIds.length >= 5) return;
    setPotIds((prev) => [...prev, id]);
  };

  const removeSlot = (index: number) => {
    setPotIds((prev) => prev.filter((_, idx) => idx !== index));
  };

  // Inventory-based recipe recommendations (real check against player's current stock)
  const craftableRecommendations = useMemo(() => {
    return CURATED_RECIPES.map((rec) => {
      const counts: Record<string, number> = {};
      rec.requiredIngredients.forEach((id) => {
        counts[id] = (counts[id] ?? 0) + 1;
      });
      const canCraft = Object.entries(counts).every(
        ([id, need]) => (profile.inventory[id] ?? 0) >= need
      );
      const preview = simulateCooking(rec.requiredIngredients);
      return { rec, canCraft, preview };
    }).sort((a, b) => Number(b.canCraft) - Number(a.canCraft));
  }, [profile.inventory]);

  return (
    <div className="h-full flex flex-col bg-[#0b1114] overflow-hidden">
      {/* Official TotK Artwork Banner */}
      <TotkModuleBanner
        title="Calculadora Inteligente de Culinária & Elixires"
        subtitle="Regras reais da panela de Tears of the Kingdom: soma de potências, cancelamento de efeitos opostos, crítico garantido e assistente por inventário."
        artSrc={MODULE_HERO_ART.cooking}
        artPosition="center 40%"
        icon={<Flame className="w-5 h-5 text-[#f3d16c]" />}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-[#fda4af] cursor-pointer">
              <input
                type="checkbox"
                checked={bloodMoon}
                onChange={(e) => setBloodMoon(e.target.checked)}
                className="accent-[#fb7185]"
              />
              Lua de Sangue (23:30–00:15 · Crítico 100%)
            </label>
            <button
              type="button"
              onClick={() => setPotIds([])}
              className="px-3 py-1.5 rounded bg-[#0d181d]/90 border border-[#2c444f] text-xs text-[#c8dce3] hover:text-[#e6eff2] flex items-center gap-1.5 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Esvaziar panela
            </button>
          </div>
        }
      />

      {/* Main Split Workspace */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
        {/* Left: Ingredient Selector */}
        <div className="order-2 lg:order-1 lg:col-span-6 border-t lg:border-t-0 lg:border-r border-[#20323c] flex flex-col lg:overflow-hidden">
          <div className="px-4 py-3 border-b border-[#1d2e37] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ['all', 'Todos'],
                  ['mighty', 'Ataque'],
                  ['hearty', 'Hearty'],
                  ['sunny', 'Anti-Gloom'],
                  ['spicy', 'Frio'],
                  ['chilly', 'Calor'],
                  ['fireproof', 'Chamas'],
                  ['enduring', 'Vigor'],
                  ['none', 'Neutros/Crítico'],
                ] as const
              ).map(([eff, label]) => (
                <button
                  key={eff}
                  type="button"
                  onClick={() => setEffectFilter(eff)}
                  className={`px-2.5 py-1 rounded text-xs whitespace-nowrap shrink-0 ${
                    effectFilter === eff
                      ? 'bg-[#2dd4bf] text-[#081316] font-medium'
                      : 'bg-[#121d23] text-[#9bb5c0] hover:text-[#e6eff2]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-1.5 text-xs text-[#9bb5c0] cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={onlyInInventory}
                onChange={(e) => setOnlyInInventory(e.target.checked)}
                className="accent-[#2dd4bf]"
              />
              Só no inventário
            </label>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#18262e]">
            {filteredIngredients.map((ing) => {
              const qty = profile.inventory[ing.id] ?? 0;
              return (
                <div
                  key={ing.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#101a20]"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <SafeImage
                      src={INGREDIENT_ICONS[ing.id] ?? ing.image ?? '/assets/icons/icon_apple.jpg'}
                      alt={ing.namePt}
                      className="w-9 h-9 rounded object-cover border border-[#263d48] bg-[#0a1317] shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#e6eff2] truncate">
                          {ing.namePt}
                        </span>
                        <span className="text-[11px] text-[#7c9aa6] truncate">
                          {COOKING_EFFECT_META[ing.effect].labelPt.split(' ')[0]}
                          {ing.potency > 0 ? ` (Pot. ${ing.potency})` : ''}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#6c8a96] font-mono-tabular">
                        {ing.hearts > 0 ? `${ing.hearts}♥ cru` : 'Elixir/Tempero'} · +{ing.durationSec}s · {ing.sellPrice} rupias
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min={0}
                      max={999}
                      aria-label={`Estoque de ${ing.namePt}`}
                      value={qty}
                      onChange={(e) =>
                        onUpdateProfile((p) => ({
                          ...p,
                          inventory: { ...p.inventory, [ing.id]: Math.max(0, Number(e.target.value)) },
                        }))
                      }
                      className="w-12 text-right font-mono-tabular text-xs bg-[#0a1013] border border-[#243740] rounded px-1.5 py-1 text-[#e6eff2]"
                    />
                    {ing.locations[0] && (
                      <button
                        type="button"
                        aria-label={`Ver ${ing.namePt} no mapa`}
                        onClick={() =>
                          onJumpToMap(ing.locations[0].coords, ing.locations[0].layer, ing.namePt)
                        }
                        className="p-1.5 rounded text-[#8da9b5] hover:text-[#2dd4bf] hover:bg-[#16262e]"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={potIds.length >= 5}
                      onClick={() => addIngredient(ing.id)}
                      className="px-2.5 py-1 rounded bg-[#18313a] text-[#2dd4bf] text-xs font-medium hover:bg-[#21424e] disabled:opacity-40 whitespace-nowrap"
                    >
                      <Plus className="w-3 h-3 inline mr-0.5" />
                      Panela
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: 5-Slot Pot Result + Inventory Recommendations */}
        <div className="order-1 lg:order-2 lg:col-span-6 lg:overflow-y-auto p-4 md:p-5 space-y-5">
          {/* 5 Slots */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#95b1bd]">
              Panela Atual ({potIds.length}/5 ingredientes)
            </p>
            <div className="grid grid-cols-5 gap-2">
              {[0, 1, 2, 3, 4].map((slotIdx) => {
                const id = potIds[slotIdx];
                const ing = id ? COOKING_INGREDIENTS.find((i) => i.id === id) : null;
                return (
                  <div
                    key={slotIdx}
                    className={`min-h-[5.25rem] rounded border px-1.5 py-1.5 flex flex-col items-center justify-between text-center ${
                      ing
                        ? 'bg-[#122027] border-[#d4af37]/45'
                        : 'bg-[#0d1519] border-[#1f313b] border-dashed'
                    }`}
                  >
                    {ing ? (
                      <>
                        <SafeImage
                          src={INGREDIENT_ICONS[ing.id] ?? ing.image ?? '/assets/icons/icon_apple.jpg'}
                          alt={ing.namePt}
                          className="w-8 h-8 rounded object-cover border border-[#2b424d] bg-[#0a1317] shrink-0"
                        />
                        <span className="text-[10px] font-medium text-[#e6eff2] leading-tight line-clamp-1 w-full">
                          {ing.namePt}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeSlot(slotIdx)}
                          aria-label={`Remover ${ing.namePt} do slot ${slotIdx + 1}`}
                          className="text-[10px] text-[#fb7185] hover:underline"
                        >
                          Remover
                        </button>
                      </>
                    ) : (
                      <span className="text-[11px] text-[#506a76] m-auto">Vazio</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Live Simulation Output */}
          <div
            data-testid="cooking-result-card"
            className={`p-4 rounded border space-y-3 ${
              sim.isDubious
                ? 'bg-[#1f1417] border-[#fb7185]/45'
                : 'bg-[#101c22] border-[#284752]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs text-[#2dd4bf]">
                  {sim.isElixir ? 'Elixir Calculado' : 'Resultado na Panela'}
                </p>
                <h2 className="text-base font-semibold text-[#e6eff2] mt-0.5">{sim.dishNamePt}</h2>
                <p className="text-xs text-[#a9c5cf] mt-0.5">
                  {sim.effectLabelPt}
                  {sim.effectTier > 0 ? ` · Nível ${sim.effectTier}` : ''}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-[11px] text-[#8da9b5]">Venda estimada</p>
                <p className="font-mono-tabular text-base font-bold text-[#f3d16c] inline-flex items-center justify-end gap-1">
                  <RupeeIcon className="w-4 h-4" />
                  {sim.sellPrice}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 border-y border-[#1e333d] py-2.5 text-center">
              <div>
                <p className="text-[11px] text-[#7c9aa6]">Recuperação</p>
                <p className="font-mono-tabular text-sm font-semibold text-[#fb7185] inline-flex items-center justify-center gap-1 mt-0.5">
                  <HeartIcon className="w-3.5 h-3.5" />
                  {sim.effect === 'hearty'
                    ? `Total +${sim.yellowHearts}`
                    : sim.effect === 'sunny'
                      ? `+${sim.gloomRecovered} Gloom`
                      : `${sim.heartsRestored}`}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#7c9aa6]">Intensidade</p>
                <p className="font-mono-tabular text-sm font-semibold text-[#2dd4bf]">
                  {sim.effectTier > 0 ? `Nível ${sim.effectTier}` : 'Cura'}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#7c9aa6]">Duração</p>
                <p className="font-mono-tabular text-sm font-semibold text-[#e6eff2]">
                  {sim.durationFormatted}
                </p>
              </div>
            </div>

            {sim.criticalNote && (
              <p className={`text-xs ${sim.guaranteedCritical ? 'text-[#f3d16c]' : 'text-[#8da9b5]'}`}>
                {sim.criticalNote}
              </p>
            )}

            {sim.ruleNotes.map((n, i) => (
              <p key={i} className="text-xs text-[#c5d9e0]">
                · {n}
              </p>
            ))}

            {sim.preservationWarnings.length > 0 && (
              <div className="p-2.5 rounded bg-[#231d11] border border-[#d4af37]/40 text-xs text-[#f3d16c] space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  Alerta de Preservação de Materiais Raros
                </div>
                {sim.preservationWarnings.map((w, i) => (
                  <p key={i} className="text-[11px] text-[#ebd699]">{w}</p>
                ))}
              </div>
            )}
          </div>

          {/* Curated & Inventory-Aware Recipes */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#e6eff2]">
              Receitas Recomendadas & Assistente por Inventário
            </h3>
            <div className="space-y-2">
              {craftableRecommendations.map(({ rec, canCraft, preview }) => (
                <div
                  key={rec.id}
                  className="p-3 rounded bg-[#0e171c] border border-[#1f313b] flex items-start justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-[#e6eff2]">{rec.namePt}</span>
                      <span
                        className={`text-[11px] font-medium ${
                          canCraft ? 'text-[#2dd4bf]' : 'text-[#7c9aa6]'
                        }`}
                      >
                        · {canCraft ? 'Disponível no inventário' : 'Faltam ingredientes'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#9bb5c0]">{rec.optionalNotes}</p>
                    <p className="text-[11px] text-[#6c8a96] font-mono-tabular">
                      Uso: {rec.useCase} · {preview.durationFormatted} · {preview.sellPrice} rupias
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPotIds(rec.requiredIngredients)}
                    className="px-2.5 py-1.5 rounded bg-[#162b33] text-[#2dd4bf] text-xs font-medium hover:bg-[#1f3d48] whitespace-nowrap shrink-0"
                  >
                    Simular
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
