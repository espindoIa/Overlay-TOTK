import React, { useEffect, useMemo, useState } from 'react';
import { MapPin, Plus, Swords } from 'lucide-react';
import { FUSION_MATERIAL_ICONS, MODULE_HERO_ART, WEAPON_ART } from '../data/totkVisuals';
import { FUSION_MATERIALS, WEAPONS_CATALOG } from '../data/weaponsAndFusion';
import { WeaponType } from '../types/totk';
import { calculateFusion, formatCoords, FusionContext } from '../utils/totkEngine';
import { equipmentSites } from '../data/equipmentMap';
import { EquipmentLocations, type JumpToMap } from './EquipmentLocations';
import { SafeImage } from './SafeImage';
import { TotkModuleBanner } from './TotkIcons';

interface WeaponsAndFusionViewProps {
  focusedId?: string | null;
  onJumpToMap: JumpToMap;
}

export const WeaponsAndFusionView: React.FC<WeaponsAndFusionViewProps> = ({
  focusedId,
  onJumpToMap,
}) => {
  const [subTab, setSubTab] = useState<'fusion' | 'catalog'>('fusion');
  const [weaponId, setWeaponId] = useState<string>(
    WEAPONS_CATALOG.some((w) => w.id === focusedId) ? (focusedId as string) : 'wpn-scimitar-seven'
  );
  const [materialId, setMaterialId] = useState<string>('mat-silver-lynel-saber');
  const [typeFilter, setTypeFilter] = useState<WeaponType | 'all'>('all');
  const [sortBy, setSortBy] = useState<'attack' | 'durability'>('attack');

  const [ctx, setCtx] = useState<FusionContext>({
    isWet: false,
    isLowDurability: false,
    isLastHit: false,
    isFlurryRush: false,
    isSneakstrike: false,
    hasBoneProficiency: false,
    attackUpLevel: 0,
  });

  const selectedWeapon = useMemo(
    () => WEAPONS_CATALOG.find((w) => w.id === weaponId) ?? WEAPONS_CATALOG[0],
    [weaponId]
  );

  useEffect(() => {
    if (focusedId && WEAPONS_CATALOG.some(item => item.id === focusedId)) {
      setWeaponId(focusedId);
      setSubTab('fusion');
    }
  }, [focusedId]);

  const selectedSites = equipmentSites(selectedWeapon.nameEn, 'weapon');
  const selectedMaterial = useMemo(
    () => FUSION_MATERIALS.find((m) => m.id === materialId) ?? null,
    [materialId]
  );

  const fusionResult = useMemo(
    () => calculateFusion(selectedWeapon, selectedMaterial, ctx),
    [selectedWeapon, selectedMaterial, ctx]
  );

  const rankedWeapons = useMemo(() => {
    const list = WEAPONS_CATALOG.filter((w) => typeFilter === 'all' || w.type === typeFilter);
    return [...list].sort((a, b) =>
      sortBy === 'durability' ? b.durability - a.durability : b.baseAttack - a.baseAttack
    );
  }, [typeFilter, sortBy]);

  return (
    <div className="h-full flex flex-col bg-[#0b1114] overflow-hidden">
      {/* Official TotK Artwork Banner */}
      <TotkModuleBanner
        title="Armas e Fusão"
        subtitle="Encontre equipamentos e simule o dano das combinações."
        artSrc={MODULE_HERO_ART.weapons}
        artPosition="center 35%"
        icon={<Swords className="w-5 h-5 text-[#2dd4bf]" />}
        actions={
          <div className="flex items-center p-0.5 rounded bg-[#0d181d]/90 border border-[#2c444f]">
            <button
              type="button"
              onClick={() => setSubTab('fusion')}
              className={`px-3.5 py-1.5 rounded text-xs font-medium whitespace-nowrap ${
                subTab === 'fusion' ? 'bg-[#2dd4bf] text-[#081316]' : 'text-[#a9c2cc] hover:text-[#e6eff2]'
              }`}
            >
              Assistente de Fusão
            </button>
            <button
              type="button"
              onClick={() => setSubTab('catalog')}
              className={`px-3.5 py-1.5 rounded text-xs font-medium whitespace-nowrap ${
                subTab === 'catalog' ? 'bg-[#2dd4bf] text-[#081316]' : 'text-[#a9c2cc] hover:text-[#e6eff2]'
              }`}
            >
              Enciclopédia & Rankings
            </button>
          </div>
        }
      />

      {subTab === 'fusion' ? (
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Selectors Column */}
            <div className="lg:col-span-7 space-y-5">
              {/* Quick Build Presets */}
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#95b1bd]">Combinações Meta Rápidas</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setWeaponId('wpn-scimitar-seven');
                      setMaterialId('mat-silver-lynel-saber');
                      setCtx({ isWet: false, isLowDurability: false, isLastHit: false, isFlurryRush: false, isSneakstrike: false, hasBoneProficiency: false, attackUpLevel: 3 });
                    }}
                    className="px-3 py-1.5 rounded bg-[#132128] border border-[#243740] text-xs text-[#e6eff2] hover:border-[#2dd4bf]"
                  >
                    Cimitarra dos Sete + Silver Lynel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWeaponId('wpn-royal-guard-claymore-pristine');
                      setMaterialId('mat-molduga-jaw');
                      setCtx({ isWet: false, isLowDurability: true, isLastHit: true, isFlurryRush: false, isSneakstrike: false, hasBoneProficiency: true, attackUpLevel: 3 });
                    }}
                    className="px-3 py-1.5 rounded bg-[#132128] border border-[#243740] text-xs text-[#f3d16c] hover:border-[#d4af37]"
                  >
                    Lynel Backscratcher (800+ dano!)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWeaponId('wpn-lightscale-trident');
                      setMaterialId('mat-silver-lynel-saber');
                      setCtx({ isWet: true, isLowDurability: false, isLastHit: false, isFlurryRush: false, isSneakstrike: false, hasBoneProficiency: false, attackUpLevel: 3 });
                    }}
                    className="px-3 py-1.5 rounded bg-[#132128] border border-[#243740] text-xs text-[#38bdf8] hover:border-[#38bdf8]"
                  >
                    Tridente Zora + Sidon Molhado
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWeaponId('wpn-savage-lynel-bow');
                      setMaterialId('mat-gibdo-bone');
                      setCtx({ isWet: false, isLowDurability: false, isLastHit: false, isFlurryRush: false, isSneakstrike: false, hasBoneProficiency: true, attackUpLevel: 3 });
                    }}
                    className="px-3 py-1.5 rounded bg-[#132128] border border-[#243740] text-xs text-[#fb7185] hover:border-[#fb7185]"
                  >
                    Arco 5× + Osso de Gibdo
                  </button>
                </div>
              </div>

              {/* Base Equipment Selector */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="fusion-weapon-select" className="block text-xs font-semibold text-[#95b1bd] mb-1.5">
                    1. Equipamento Base
                  </label>
                  <select
                    id="fusion-weapon-select"
                    value={weaponId}
                    onChange={(e) => setWeaponId(e.target.value)}
                    className="w-full bg-[#10191e] border border-[#243740] rounded px-3 py-2 text-xs text-[#e6eff2] focus:outline-none focus:border-[#2dd4bf]"
                  >
                    {WEAPONS_CATALOG.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.namePt} (Base {w.baseAttack} · Durab. {w.durability})
                      </option>
                    ))}
                  </select>
                  <p className="text-[11px] text-[#7c9aa6] mt-1.5 leading-relaxed">
                    {selectedWeapon.traitNamePt} — {selectedWeapon.traitDesc}
                  </p>
                </div>

                <div>
                  <label htmlFor="fusion-material-select" className="block text-xs font-semibold text-[#95b1bd] mb-1.5">
                    2. Material de Fusão
                  </label>
                  <select
                    id="fusion-material-select"
                    value={materialId}
                    onChange={(e) => setMaterialId(e.target.value)}
                    className="w-full bg-[#10191e] border border-[#243740] rounded px-3 py-2 text-xs text-[#e6eff2] focus:outline-none focus:border-[#2dd4bf]"
                  >
                    {FUSION_MATERIALS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.namePt} (+{m.fuseAttack})
                      </option>
                    ))}
                  </select>
                  {selectedMaterial && (
                    <p className="text-[11px] text-[#7c9aa6] mt-1.5 leading-relaxed">
                      Origem: {selectedMaterial.source}. {selectedMaterial.applications[0]}
                    </p>
                  )}
                </div>
              </div>

              {/* Tactical Modifiers */}
              <div className="p-4 rounded bg-[#10191e] border border-[#20323c] space-y-3">
                <h2 className="text-xs font-semibold text-[#e6eff2]">
                  3. Condições de Combate & Multiplicadores Ativos
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                  {(
                    [
                      ['isWet', 'Molhado / Sidon (2× Zora)'],
                      ['isLowDurability', 'Últimos 3 golpes (2×)'],
                      ['isLastHit', 'Último golpe (4× Guarda Real)'],
                      ['isFlurryRush', 'Flurry Rush (2× Real)'],
                      ['isSneakstrike', 'Golpe Furtivo (8×/16×)'],
                      ['hasBoneProficiency', 'Radiant 2★ (1.8× Osso)'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-[#c8dce3] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={ctx[key]}
                        onChange={(e) => setCtx((prev) => ({ ...prev, [key]: e.target.checked }))}
                        className="accent-[#2dd4bf]"
                      />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>

                <div className="pt-2 border-t border-[#1e2f38] flex items-center gap-3">
                  <span className="text-xs text-[#95b1bd]">Bônus de Ataque (Comida ou Armadura):</span>
                  <div className="flex items-center gap-1">
                    {([0, 1, 2, 3] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setCtx((prev) => ({ ...prev, attackUpLevel: lvl }))}
                        className={`px-2.5 py-1 rounded text-xs font-mono-tabular ${
                          ctx.attackUpLevel === lvl
                            ? 'bg-[#2dd4bf] text-[#081316] font-semibold'
                            : 'bg-[#0b1216] text-[#8da9b5] border border-[#243740]'
                        }`}
                      >
                        {lvl === 0 ? '0' : `Lv.${lvl}`}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Live Calculation Result Card */}
            <div className="lg:col-span-5 space-y-4">
              <div className="p-5 rounded bg-[#101c22] border border-[#2c4c57] space-y-4">
                {/* Visual TotK Fuse Pair Preview */}
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded border border-[#2dd4bf]/45 overflow-hidden bg-[#0a1317] shrink-0">
                    <SafeImage
                      src={WEAPON_ART[selectedWeapon.id] ?? MODULE_HERO_ART.weapons}
                      alt={selectedWeapon.namePt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="w-7 h-7 rounded-full bg-[#132a31] border border-[#d4af37]/50 flex items-center justify-center shrink-0">
                    <Plus className="w-4 h-4 text-[#f3d16c]" />
                  </div>
                  {selectedMaterial && (
                    <div className="w-16 h-16 rounded border border-[#d4af37]/45 overflow-hidden bg-[#0a1317] shrink-0">
                      <SafeImage
                        src={FUSION_MATERIAL_ICONS[selectedMaterial.id] ?? '/assets/icons/icon_bokoblin_horn.jpg'}
                        alt={selectedMaterial.namePt}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-[#2dd4bf] uppercase tracking-wider font-semibold">
                      Fusão Zonai
                    </p>
                    <h2 className="text-sm font-semibold text-[#e6eff2] mt-0.5 leading-snug">
                      {selectedWeapon.namePt} + {selectedMaterial?.namePt ?? 'Sem material'}
                    </h2>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 border-y border-[#1e353f] py-3">
                  <div>
                    <p className="text-[11px] text-[#7c9aa6]">Exibido Inventário</p>
                    <p className="font-mono-tabular text-2xl font-bold text-[#e6eff2]" data-testid="fusion-displayed-atk">
                      {fusionResult.displayedAttack}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#7c9aa6]">Dano Real / Golpe</p>
                    <p className="font-mono-tabular text-2xl font-bold text-[#2dd4bf]" data-testid="fusion-true-dmg">
                      {fusionResult.trueDamagePerHit}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#7c9aa6]">Durabilidade</p>
                    <p className="font-mono-tabular text-2xl font-bold text-[#f3d16c]">
                      {fusionResult.finalDurability}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  <p className="font-medium text-[#e6eff2]">{fusionResult.traitMultiplierApplied}</p>
                  <p className="text-[#8da9b5] leading-relaxed">{fusionResult.classMultiplierNote}</p>
                  <p className="text-[#a9c5cf]">{fusionResult.shieldOrArrowSummary}</p>
                </div>

                {fusionResult.activeSynergies.length > 0 && (
                  <div className="space-y-1 pt-2 border-t border-[#1e353f]">
                    <p className="text-xs font-semibold text-[#2dd4bf]">Sinergias Ativas</p>
                    <ul className="space-y-1 text-xs text-[#d6e5ea]">
                      {fusionResult.activeSynergies.map((s, idx) => (
                        <li key={idx}>· {s}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {selectedMaterial?.keepForUpgrades && (
                  <p className="text-xs text-[#fbbf24] pt-2 border-t border-[#1e353f]">
                    Alerta de Preservação: {selectedMaterial.keepForUpgrades}
                  </p>
                )}

                <EquipmentLocations sites={selectedSites} onJumpToMap={onJumpToMap} />
                {selectedWeapon.condition === 'pristine' && selectedSites.length > 0 && (
                  <p className="text-xs text-[#a1bac3]">O atlas identifica o equipamento. Confira sua condição ao recolhê-lo.</p>
                )}
                <div className="flex flex-wrap gap-2 pt-2">
                  {selectedWeapon.locations[0] && selectedSites.length === 0 && (
                    <button type="button" onClick={() => {
                      const location = selectedWeapon.locations[0];
                      onJumpToMap(location.coords, location.layer, selectedWeapon.namePt);
                    }} className="rounded bg-[#162d36] px-3 py-2 text-xs text-[#8ee6d1]">
                      Ver referência do guia
                    </button>
                  )}
                  {selectedMaterial && (
                    <button
                      type="button"
                      onClick={() =>
                        onJumpToMap(selectedMaterial.coords, selectedMaterial.layer, selectedMaterial.namePt)
                      }
                      className="flex-1 py-2 px-3 rounded bg-[#1c2824] text-[#f3d16c] text-xs font-medium hover:bg-[#263630] flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      Onde achar material
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Catalog Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  ['all', 'Todos'],
                  ['one_handed', '1 Mão'],
                  ['two_handed', '2 Mãos'],
                  ['spear', 'Lanças'],
                  ['bow', 'Arcos'],
                  ['shield', 'Escudos'],
                ] as const
              ).map(([t, label]) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded text-xs font-medium ${
                    typeFilter === t
                      ? 'bg-[#2dd4bf] text-[#081316]'
                      : 'bg-[#121d23] text-[#9bb5c0] hover:text-[#e6eff2]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-[#8da9b5]">Ranking:</span>
              <button
                type="button"
                onClick={() => setSortBy('attack')}
                className={`px-2.5 py-1 rounded ${
                  sortBy === 'attack' ? 'bg-[#1b353e] text-[#2dd4bf]' : 'text-[#8da9b5]'
                }`}
              >
                Ataque Base
              </button>
              <button
                type="button"
                onClick={() => setSortBy('durability')}
                className={`px-2.5 py-1 rounded ${
                  sortBy === 'durability' ? 'bg-[#1b353e] text-[#2dd4bf]' : 'text-[#8da9b5]'
                }`}
              >
                Durabilidade
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#20323c] rounded">
            <table className="w-full text-xs">
              <thead className="bg-[#10191e] text-[#8da9b5] border-b border-[#20323c]">
                <tr>
                  <th className="text-left px-3 py-2.5 font-medium">Equipamento</th>
                  <th className="text-left px-3 py-2.5 font-medium">Condição</th>
                  <th className="text-right px-3 py-2.5 font-medium">Base</th>
                  <th className="text-right px-3 py-2.5 font-medium">Durab.</th>
                  <th className="text-left px-3 py-2.5 font-medium">Traço & Fusão Ideal</th>
                  <th className="text-right px-3 py-2.5 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a2931] bg-[#0d1519]">
                {rankedWeapons.map((w) => (
                  <tr key={w.id} className="hover:bg-[#111d23]">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <SafeImage
                          src={WEAPON_ART[w.id] ?? MODULE_HERO_ART.weapons}
                          alt={w.namePt}
                          className="w-9 h-9 rounded object-cover border border-[#2b424d] shrink-0 bg-[#0a1216]"
                        />
                        <div>
                          <div className="font-semibold text-[#e6eff2]">{w.namePt}</div>
                          <div className="text-[11px] text-[#7c9aa6]">{w.nameEn}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-[#9bb5c0] capitalize">{w.condition}</td>
                    <td className="px-3 py-2.5 text-right font-mono-tabular font-semibold text-[#2dd4bf]">
                      {w.baseAttack}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono-tabular text-[#f3d16c]">
                      {w.durability}
                    </td>
                    <td className="px-3 py-2.5 max-w-md">
                      <div className="text-[#d6e5ea]">{w.traitNamePt}</div>
                      <div className="text-[11px] text-[#7c9aa6] mt-0.5">
                        Reposição: {w.replaceableAt}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setWeaponId(w.id);
                          setSubTab('fusion');
                        }}
                        className="text-[#2dd4bf] hover:underline"
                      >
                        Fundir
                      </button>
                      {w.locations[0] && (
                        <button
                          type="button"
                          onClick={() =>
                            (() => {
                              const match = equipmentSites(w.nameEn, 'weapon')[0];
                              onJumpToMap(match?.coords ?? w.locations[0].coords, match?.layer ?? w.locations[0].layer, w.namePt, match?.id);
                            })()
                          }
                          className="text-[#f3d16c] hover:underline"
                        >
                          Mapa
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
