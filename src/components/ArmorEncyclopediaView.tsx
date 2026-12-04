import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Check, MapPin, Shield } from 'lucide-react';
import { ARMOR_SETS } from '../data/armor';
import { ARMOR_SET_ART, MODULE_HERO_ART } from '../data/totkVisuals';
import { ArmorSet, PlayerProfile } from '../types/totk';
import { computeArmorUpgradePlan, formatCoords, formatPoiCoords, normalizeText } from '../utils/totkEngine';
import { equipmentSites } from '../data/equipmentMap';
import { EquipmentLocations, type JumpToMap } from './EquipmentLocations';
import { SafeImage } from './SafeImage';
import { RupeeIcon, TotkModuleBanner } from './TotkIcons';

interface ArmorEncyclopediaViewProps {
  profile: PlayerProfile;
  focusedId?: string | null;
  onUpdateProfile: (updater: (p: PlayerProfile) => PlayerProfile) => void;
  onJumpToMap: JumpToMap;
}

const EFFECT_FILTERS: { id: string; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'defense', label: 'Defesa' },
  { id: 'attack', label: 'Ataque' },
  { id: 'cold', label: 'Frio' },
  { id: 'flame', label: 'Chamas' },
  { id: 'stealth', label: 'Furtividade' },
  { id: 'climbing', label: 'Escalada' },
  { id: 'slip', label: 'Chuva' },
  { id: 'glide', label: 'Queda/Voo' },
  { id: 'battery', label: 'Bateria' },
  { id: 'gloom', label: 'Gloom' },
  { id: 'bone', label: 'Ossos' },
];

export const ArmorEncyclopediaView: React.FC<ArmorEncyclopediaViewProps> = ({
  profile,
  focusedId,
  onUpdateProfile,
  onJumpToMap,
}) => {
  const [query, setQuery] = useState('');
  const [effectFilter, setEffectFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'costBenefit' | 'maxDef' | 'ease'>('costBenefit');
  const [selectedSetId, setSelectedSetId] = useState<string>(focusedId || ARMOR_SETS[0].id);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  useEffect(() => {
    if (focusedId && ARMOR_SETS.some(set => set.id === focusedId)) {
      setSelectedSetId(focusedId);
      setEffectFilter('all');
      setQuery('');
    }
  }, [focusedId]);

  const filteredSets = useMemo(() => {
    const list = ARMOR_SETS.filter(
      s => (effectFilter === 'all' || s.effectCategory === effectFilter) &&
        normalizeText([s.namePt, s.nameEn, ...s.pieces.flatMap(p => [p.namePt, p.nameEn])].join(' ')).includes(normalizeText(query))
    );
    return [...list].sort((a, b) => {
      if (sortBy === 'maxDef') return b.defenseByLevel[4] * b.pieces.length - a.defenseByLevel[4] * a.pieces.length;
      if (sortBy === 'ease') return b.easeOfAcquisition - a.easeOfAcquisition;
      return b.costBenefitScore - a.costBenefitScore;
    });
  }, [effectFilter, sortBy, query]);

  const activeSet: ArmorSet =
    filteredSets.find((s) => s.id === selectedSetId) ?? filteredSets[0] ?? ARMOR_SETS[0];

  const upgradePlan = useMemo(
    () => computeArmorUpgradePlan(activeSet, profile.ownedArmorPieces, profile.inventory),
    [activeSet, profile.ownedArmorPieces, profile.inventory]
  );

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev.slice(-1), id]
    );
  };

  const setPieceLevel = (pieceId: string, level: number) => {
    onUpdateProfile((p) => {
      const next = { ...p.ownedArmorPieces };
      if (level < 0) delete next[pieceId];
      else next[pieceId] = level;
      return { ...p, ownedArmorPieces: next };
    });
  };

  const updateInventoryQty = (itemId: string, qty: number) => {
    onUpdateProfile((p) => ({
      ...p,
      inventory: { ...p.inventory, [itemId]: Math.max(0, qty) },
    }));
  };

  const comparedSets = compareIds
    .map((id) => ARMOR_SETS.find((s) => s.id === id))
    .filter((x): x is ArmorSet => Boolean(x));

  return (
    <div className="h-full flex flex-col bg-[#0b1114] overflow-hidden">
      {/* Official TotK Artwork Banner */}
      <TotkModuleBanner
        title="Armaduras"
        subtitle="Encontre as peças, compare conjuntos e confira o custo dos aprimoramentos."
        artSrc={MODULE_HERO_ART.armor}
        artPosition="center 25%"
        icon={<Shield className="w-5 h-5 text-[#2dd4bf]" />}
        actions={
          <div className="flex items-center gap-2.5">
            <label htmlFor="armor-sort" className="text-xs text-[#a9c2cc]">
              Ordenar por
            </label>
            <select
              id="armor-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'costBenefit' | 'maxDef' | 'ease')}
              className="bg-[#0d181d]/90 border border-[#2c444f] rounded px-3 py-1.5 text-xs text-[#e6eff2] focus:outline-none focus:border-[#2dd4bf]"
            >
              <option value="costBenefit">Custo-benefício</option>
              <option value="maxDef">Defesa Máxima (4★)</option>
              <option value="ease">Facilidade de obtenção</option>
            </select>
          </div>
        }
      />

      {/* Effect Filter Row */}
      <div className="px-6 py-2.5 border-b border-[#1c2c35] flex items-center gap-1.5 overflow-x-auto shrink-0">
        <input type="search" aria-label="Buscar armaduras" placeholder="Nome da peça ou conjunto"
          value={query} onChange={event => setQuery(event.target.value)}
          className="w-44 shrink-0 rounded border border-[#2c444f] bg-[#101e25] px-2 py-1.5 text-xs" />
        {EFFECT_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setEffectFilter(f.id)}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              effectFilter === f.id
                ? 'bg-[#2dd4bf] text-[#081316]'
                : 'bg-[#121d23] text-[#9bb5c0] hover:text-[#e6eff2]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Main Split Body */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
        {/* Left List */}
        <div className="w-full lg:w-72 shrink-0 max-h-56 lg:max-h-none border-b lg:border-b-0 lg:border-r border-[#20323c] overflow-y-auto divide-y divide-[#1a2931]">
          {filteredSets.length === 0 && <p className="p-4 text-sm text-[#a1bac3]">Nenhuma armadura para esta busca.</p>}
          {filteredSets.map((set) => {
            const ownedCount = set.pieces.filter((p) => (profile.ownedArmorPieces[p.id] ?? -1) >= 0).length;
            const maxDef = set.defenseByLevel[4] * set.pieces.length;
            const isSelected = set.id === activeSet.id;
            const isCompared = compareIds.includes(set.id);
            return (
              <div
                key={set.id}
                className={`px-4 py-3.5 transition-colors ${
                  isSelected ? 'bg-[#14232a]' : 'hover:bg-[#101a1f]'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedSetId(set.id)}
                    className="text-left flex items-start gap-3 flex-1 min-w-0"
                  >
                    <SafeImage
                      src={ARMOR_SET_ART[set.id] ?? set.image ?? MODULE_HERO_ART.armor}
                      alt={set.namePt}
                      className="w-11 h-11 rounded object-cover border border-[#2b424d] shrink-0 bg-[#0d171c]"
                    />
                    <div className="min-w-0 flex-1">
                      <h2 className="text-sm font-semibold text-[#e6eff2] truncate">
                        {set.namePt}
                      </h2>
                      <p className="text-xs text-[#7c9aa6] mt-0.5">
                        {set.nameEn} · Máx. {maxDef} def · {ownedCount}/{set.pieces.length} peças
                      </p>
                      <p className="text-xs text-[#a5bfc9] mt-1 line-clamp-2">{set.effect}</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCompare(set.id)}
                    aria-pressed={isCompared}
                    aria-label={`Comparar ${set.namePt}`}
                    className={`px-2 py-1 rounded text-[11px] border whitespace-nowrap shrink-0 ${
                      isCompared
                        ? 'bg-[#2a2312] border-[#d4af37] text-[#f3d16c]'
                        : 'bg-[#0e171c] border-[#243740] text-[#8da9b5] hover:text-[#e6eff2]'
                    }`}
                  >
                    <ArrowLeftRight className="w-3 h-3 inline mr-1" />
                    {isCompared ? 'Comparando' : 'Comparar'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Right Detail & Upgrade Planner */}
        <div hidden={filteredSets.length === 0} className="flex-1 min-w-0 lg:overflow-y-auto p-4 md:p-6 space-y-6">
          {/* Side-by-Side Comparison Banner (when 2 sets selected) */}
          {comparedSets.length === 2 && (
            <section className="p-4 rounded bg-[#101a20] border border-[#3a321d] space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[#f3d16c]">
                  Comparação Lado a Lado
                </h2>
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="text-xs text-[#8da9b5] hover:text-[#e6eff2]"
                >
                  Limpar comparação
                </button>
              </div>
              <div className="grid grid-cols-2 gap-4 text-xs">
                {comparedSets.map((cs) => (
                  <div key={cs.id} className="space-y-1.5">
                    <p className="text-sm font-semibold text-[#e6eff2]">{cs.namePt}</p>
                    <p className="text-[#9bb5c0] font-mono-tabular">
                      Defesa: {cs.baseDefensePerPiece * cs.pieces.length} base → {cs.defenseByLevel[4] * cs.pieces.length} em 4★
                    </p>
                    <p className="text-[#2dd4bf]">{cs.effect}</p>
                    <p className="text-[#b8cfd8]">Bônus 2★: {cs.setBonus}</p>
                    <p className="text-[#8da9b5]">
                      Facilidade: {cs.easeOfAcquisition}/5 · Estágio: {cs.stage === 'early' ? 'Inicial' : cs.stage === 'mid' ? 'Intermediário' : 'Avançado'}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Active Armor Header */}
          <div className="flex flex-col lg:flex-row gap-6 items-start">
            <div className="relative shrink-0 rounded overflow-hidden border border-[#d4af37]/35 bg-[#0d171c]">
              <SafeImage
                src={ARMOR_SET_ART[activeSet.id] ?? activeSet.image ?? MODULE_HERO_ART.armor}
                alt={activeSet.namePt}
                className="w-full lg:w-52 h-44 object-cover"
              />
            </div>
            <div className="flex-1 space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-[#2dd4bf]">
                <span>{activeSet.nameEn}</span>
                <span aria-hidden="true">·</span>
                <span>Estágio {activeSet.stage === 'early' ? 'Inicial' : activeSet.stage === 'mid' ? 'Intermediário' : 'Avançado'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  Defesa Atual {upgradePlan.currentTotalDefense}/{upgradePlan.maxTotalDefense}
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#e6eff2]">
                {activeSet.namePt}
              </h2>
              <p className="text-sm text-[#c7dce3] leading-relaxed">{activeSet.effect}</p>
              <p className="text-xs text-[#f3d16c]">
                Bônus de Conjunto (2★): {activeSet.setBonus}
              </p>
              <div className="text-xs text-[#8da9b5] flex flex-wrap gap-x-3 gap-y-1 pt-1">
                <span>Recomendado: {activeSet.recommendedFor.join(' · ')}</span>
                <span>·</span>
                <span>Alternativas: {activeSet.alternatives.join(', ')}</span>
              </div>
            </div>
          </div>

          {/* Defense Progression Table */}
          <div className="grid grid-cols-5 gap-2 border-y border-[#1e303a] py-3 text-center">
            {activeSet.defenseByLevel.map((def, lvl) => (
              <div key={lvl}>
                <div className="text-[11px] text-[#7c9aa6]">{lvl === 0 ? 'Base (0★)' : `${lvl}★`}</div>
                <div className="font-mono-tabular text-base font-semibold text-[#e6eff2] mt-0.5">
                  {def * activeSet.pieces.length}
                </div>
                <div className="text-[11px] text-[#607d89] font-mono-tabular">
                  ({def}/peça)
                </div>
              </div>
            ))}
          </div>

          {/* Individual Pieces + Ownership + Direct Map Links */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-[#e6eff2]">
              Peças, Localizações & Nível de Aprimoramento
            </h3>
            <div className="divide-y divide-[#1c2d36] border border-[#20323c] rounded bg-[#0e171c]">
              {activeSet.pieces.map((piece) => {
                const lvl = profile.ownedArmorPieces[piece.id] ?? -1;
                const sites = equipmentSites(piece.nameEn, 'armor');
                const exact = sites[0];
                return (
                  <div key={piece.id} className="p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Shield className="w-3.5 h-3.5 text-[#2dd4bf] shrink-0" />
                        <span className="text-sm font-medium text-[#e6eff2]">{piece.namePt}</span>
                        {piece.priceRupees && (
                          <span className="text-xs font-mono-tabular text-[#f3d16c] inline-flex items-center gap-1">
                            · <RupeeIcon className="w-3.5 h-3.5 inline" />
                            {piece.priceRupees.toLocaleString('pt-BR')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#9bb5c0]">{exact ? exact.hintGuided : piece.howToGet}</p>
                      {sites.length > 1 && <EquipmentLocations sites={sites} onJumpToMap={onJumpToMap} />}
                      <p className="text-[11px] text-[#6c8a96] font-mono-tabular">
                        {exact ? `Baú · ${formatPoiCoords(exact)}` : `Referência do guia · ${piece.region} · ${formatCoords(piece.coords)}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label={`Nível de ${piece.namePt}`}
                        value={lvl}
                        onChange={(e) => setPieceLevel(piece.id, Number(e.target.value))}
                        className="bg-[#0b1114] border border-[#263c47] rounded px-2.5 py-1.5 text-xs text-[#e6eff2] focus:outline-none focus:border-[#2dd4bf]"
                      >
                        <option value={-1}>Não obtida</option>
                        <option value={0}>Obtida (0★)</option>
                        {activeSet.upgradable && (
                          <>
                            <option value={1}>1★ Aprimorada</option>
                            <option value={2}>2★ Bônus Ativo</option>
                            <option value={3}>3★ Avançada</option>
                            <option value={4}>4★ Máximo</option>
                          </>
                        )}
                      </select>
                      <button
                        type="button"
                        onClick={() => onJumpToMap(exact?.coords ?? piece.coords, exact?.layer ?? piece.layer, piece.namePt, exact?.id)}
                        className="px-3 py-1.5 rounded bg-[#162a32] text-[#2dd4bf] text-xs font-medium hover:bg-[#1e3944] flex items-center gap-1 whitespace-nowrap"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        Ver no mapa
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Smart Upgrade Material Calculator */}
          {activeSet.upgradable && (
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-[#e6eff2]">
                    Planejador de Aprimoramentos até 4★ (Descontando Inventário)
                  </h3>
                  <p className="text-xs text-[#8da9b5]">
                    Ajuste sua quantidade atual para ver exatamente o que ainda falta farmar.
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-[#8da9b5]">Rupias restantes</p>
                  <p className="font-mono-tabular text-base font-semibold text-[#f3d16c] inline-flex items-center justify-end gap-1.5">
                    <RupeeIcon className="w-4 h-4" />
                    {upgradePlan.totalRupeesRemaining.toLocaleString('pt-BR')} rupias
                  </p>
                </div>
              </div>

              {upgradePlan.missingMaterials.length === 0 ? (
                <div className="p-4 rounded bg-[#10261f] border border-[#2dd4bf]/40 text-xs text-[#2dd4bf] flex items-center gap-2">
                  <Check className="w-4 h-4" />
                  Todas as peças deste conjunto já estão no nível máximo (4★)!
                </div>
              ) : (
                <div className="overflow-x-auto border border-[#20323c] rounded">
                  <table className="w-full text-xs">
                    <thead className="bg-[#10191e] text-[#8da9b5] border-b border-[#20323c]">
                      <tr>
                        <th className="text-left px-3 py-2 font-medium">Material</th>
                        <th className="text-right px-3 py-2 font-medium">Necessário</th>
                        <th className="text-right px-3 py-2 font-medium">No Inventário</th>
                        <th className="text-right px-3 py-2 font-medium">Faltam</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1a2931] bg-[#0d1519]">
                      {upgradePlan.missingMaterials.map((row) => (
                        <tr key={row.itemId} className="hover:bg-[#111d23]">
                          <td className="px-3 py-2 text-[#e6eff2] font-medium">{row.namePt}</td>
                          <td className="px-3 py-2 text-right font-mono-tabular text-[#b8cfd8]">
                            {row.required}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <input
                              type="number"
                              min={0}
                              max={999}
                              aria-label={`Quantidade de ${row.namePt} no inventário`}
                              value={row.owned}
                              onChange={(e) => updateInventoryQty(row.itemId, Number(e.target.value))}
                              className="w-16 text-right font-mono-tabular bg-[#0a1013] border border-[#243740] rounded px-2 py-0.5 text-[#e6eff2] focus:outline-none focus:border-[#2dd4bf]"
                            />
                          </td>
                          <td
                            className={`px-3 py-2 text-right font-mono-tabular font-semibold ${
                              row.missing === 0 ? 'text-[#2dd4bf]' : 'text-[#fbbf24]'
                            }`}
                          >
                            {row.missing === 0 ? 'Completo' : row.missing}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
