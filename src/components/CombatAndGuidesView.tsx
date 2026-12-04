import React, { useState } from 'react';
import { BookOpen, Eye, EyeOff, MapPin, ShieldAlert, Swords } from 'lucide-react';
import { COMBAT_TECHNIQUES, ENEMIES_CATALOG, GUIDE_QUESTS } from '../data/combatAndQuests';
import { ENEMY_ART, MODULE_HERO_ART, QUEST_ART } from '../data/totkVisuals';
import { Coordinates3D, MapLayer, PlayerProfile, SpoilerSettings } from '../types/totk';
import { formatCoords } from '../utils/totkEngine';
import { SafeImage } from './SafeImage';
import { TotkModuleBanner } from './TotkIcons';

interface CombatViewProps {
  spoilers: SpoilerSettings;
  focusedId?: string | null;
  onRevealSpoiler: (id: string) => void;
  onJumpToMap: (coords: Coordinates3D, layer: MapLayer, label: string) => void;
}

export const CombatView: React.FC<CombatViewProps> = ({
  spoilers,
  focusedId,
  onRevealSpoiler,
  onJumpToMap,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    ENEMIES_CATALOG.some((e) => e.id === focusedId) ? (focusedId as string) : ENEMIES_CATALOG[0].id
  );
  const [compactCombatMode, setCompactCombatMode] = useState<boolean>(false);
  const [controllerLayout, setControllerLayout] = useState<'dualsense' | 'xbox' | 'switch'>('dualsense');

  const activeEnemy = ENEMIES_CATALOG.find((e) => e.id === selectedId) ?? ENEMIES_CATALOG[0];
  const isMasked =
    !spoilers.revealedIds.includes(activeEnemy.id) &&
    (activeEnemy.spoilerLevel > spoilers.level ||
      Boolean(activeEnemy.spoilerTopic && spoilers.maskedTopics[activeEnemy.spoilerTopic]));

  return (
    <div className="h-full flex flex-col bg-[#0b1114] overflow-hidden">
      <TotkModuleBanner
        title="Assistente de Combate & Enciclopédia de Inimigos"
        subtitle="Fraquezas verificadas, HP real, ataques perigosos, modo tático compacto e controles mapeados para DualSense, Xbox e Switch."
        artSrc={MODULE_HERO_ART.combat}
        artPosition="center 20%"
        icon={<Swords className="w-5 h-5 text-[#fb7185]" />}
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCompactCombatMode((v) => !v)}
              aria-pressed={compactCombatMode}
              className={`px-3 py-1.5 rounded text-xs font-medium border whitespace-nowrap ${
                compactCombatMode
                  ? 'bg-[#2a1a1f] border-[#fb7185] text-[#fda4af]'
                  : 'bg-[#0d181d]/90 border-[#2c444f] text-[#c8dce3] hover:text-[#e6eff2]'
              }`}
            >
              <Swords className="w-3.5 h-3.5 inline mr-1.5" />
              {compactCombatMode ? 'Modo Compacto Ativo' : 'Modo Compacto de Combate'}
            </button>

            <select
              aria-label="Layout de botões do controle"
              value={controllerLayout}
              onChange={(e) => setControllerLayout(e.target.value as 'dualsense' | 'xbox' | 'switch')}
              className="bg-[#0d181d]/90 border border-[#2c444f] rounded px-2.5 py-1.5 text-xs text-[#e6eff2]"
            >
              <option value="dualsense">DualSense (PS5)</option>
              <option value="xbox">Controle Xbox</option>
              <option value="switch">Nintendo Switch</option>
            </select>
          </div>
        }
      />

      <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
        {/* Enemy List */}
        <div className="w-full lg:w-80 shrink-0 max-h-52 lg:max-h-none border-b lg:border-b-0 lg:border-r border-[#20323c] overflow-y-auto divide-y divide-[#1a2931]">
          {ENEMIES_CATALOG.map((enemy) => {
            const selected = enemy.id === activeEnemy.id;
            return (
              <button
                key={enemy.id}
                type="button"
                onClick={() => setSelectedId(enemy.id)}
                className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors ${
                  selected ? 'bg-[#14232a]' : 'hover:bg-[#101a1f]'
                }`}
              >
                <SafeImage
                  src={ENEMY_ART[enemy.id] ?? enemy.image ?? MODULE_HERO_ART.combat}
                  alt={enemy.namePt}
                  className="w-11 h-11 rounded object-cover border border-[#2c444f] shrink-0 bg-[#0d171c]"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#e6eff2] truncate">{enemy.namePt}</div>
                  <div className="text-xs text-[#7c9aa6] font-mono-tabular mt-0.5">
                    {enemy.hp.toLocaleString('pt-BR')} HP · Dificuldade {enemy.difficulty}
                  </div>
                  <div className="text-[11px] text-[#9bb5c0] mt-0.5 truncate">
                    {enemy.weaknesses[0]}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Enemy Tactical Sheet & Techniques */}
        <div className="flex-1 lg:overflow-y-auto p-4 md:p-6 space-y-6">
          {isMasked ? (
            <div className="p-5 rounded bg-[#10191e] border border-[#2c3f49] max-w-lg space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#f3d16c]">
                <EyeOff className="w-4 h-4" />
                Ficha de chefe protegida contra spoilers
              </div>
              <p className="text-xs text-[#9bb5c0]">
                Este inimigo está oculto pelo seu filtro atual de spoilers (Nível {spoilers.level}).
              </p>
              <button
                type="button"
                onClick={() => onRevealSpoiler(activeEnemy.id)}
                className="px-3.5 py-2 rounded bg-[#1a343c] text-[#2dd4bf] text-xs font-medium hover:bg-[#224550] flex items-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" />
                Revelar estratégia deste inimigo
              </button>
            </div>
          ) : compactCombatMode ? (
            /* Ultra-scannable mid-fight sheet */
            <div className="max-w-3xl p-5 rounded bg-[#10191e] border border-[#2c434d] space-y-4">
              <div className="flex items-center justify-between border-b border-[#20323c] pb-3">
                <div>
                  <p className="text-xs text-[#fb7185]">Cartão Tático Rápido</p>
                  <h2 className="text-xl font-bold text-[#e6eff2]">{activeEnemy.namePt}</h2>
                </div>
                <span className="font-mono-tabular text-lg font-bold text-[#f3d16c]">
                  {activeEnemy.hp.toLocaleString('pt-BR')} HP
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1.5">
                  <h3 className="font-semibold text-[#2dd4bf]">Fraquezas Principais</h3>
                  {activeEnemy.weaknesses.map((w, i) => (
                    <p key={i} className="text-[#d6e5ea]">· {w}</p>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-semibold text-[#fb7185]">Ataques Perigosos</h3>
                  {activeEnemy.dangerousAttacks.map((a, i) => (
                    <p key={i} className="text-[#d6e5ea]">· {a}</p>
                  ))}
                </div>
              </div>
              <div className="pt-2 border-t border-[#20323c] text-xs space-y-1">
                <p className="font-semibold text-[#f3d16c]">Preparo Rápido</p>
                <p className="text-[#c5d9e0]">
                  Equipamento: {activeEnemy.recommendedGear.join(' · ')}
                </p>
                <p className="text-[#c5d9e0]">
                  Comida: {activeEnemy.recommendedFood.join(' · ')}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col lg:flex-row gap-5 items-start">
                <div className="shrink-0 rounded overflow-hidden border border-[#d4af37]/35 bg-[#0d171c]">
                  <SafeImage
                    src={ENEMY_ART[activeEnemy.id] ?? activeEnemy.image ?? MODULE_HERO_ART.combat}
                    alt={activeEnemy.namePt}
                    className="w-full lg:w-52 h-44 object-cover"
                  />
                </div>
                <div className="space-y-2 flex-1">
                  <p className="text-xs text-[#2dd4bf] font-mono-tabular">
                    {activeEnemy.nameEn} · {activeEnemy.hp.toLocaleString('pt-BR')} HP · Reaparece: {activeEnemy.respawn}
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#e6eff2]">
                    {activeEnemy.namePt}
                  </h2>
                  <p className="text-xs text-[#9bb5c0]">
                    Variantes: {activeEnemy.variants.join(' · ')}
                  </p>
                  <div className="flex flex-wrap gap-2 pt-2">
                    {activeEnemy.locations.map((loc, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => onJumpToMap(loc.coords, loc.layer, activeEnemy.namePt)}
                        className="px-3 py-1.5 rounded bg-[#162a32] text-[#2dd4bf] text-xs font-medium hover:bg-[#1e3944] flex items-center gap-1.5"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        {loc.label} ({formatCoords(loc.coords)})
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded bg-[#0e171c] border border-[#20323c] space-y-2">
                  <h3 className="text-xs font-semibold text-[#2dd4bf]">Fraquezas & Aberturas</h3>
                  <ul className="space-y-1.5 text-xs text-[#d6e5ea]">
                    {activeEnemy.weaknesses.map((w, i) => (
                      <li key={i}>· {w}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded bg-[#0e171c] border border-[#20323c] space-y-2">
                  <h3 className="text-xs font-semibold text-[#fb7185] flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Ataques Perigosos & Resistências
                  </h3>
                  <ul className="space-y-1.5 text-xs text-[#d6e5ea]">
                    {activeEnemy.dangerousAttacks.map((a, i) => (
                      <li key={i}>· {a}</li>
                    ))}
                    {activeEnemy.resistances.map((r, i) => (
                      <li key={`r-${i}`} className="text-[#8da9b5]">· Resistência: {r}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="p-4 rounded bg-[#10191e] border border-[#20323c] space-y-2.5">
                <h3 className="text-sm font-semibold text-[#e6eff2]">Passo a Passo da Estratégia</h3>
                <ol className="space-y-2 text-xs text-[#c7dce3] list-decimal list-inside">
                  {activeEnemy.strategySteps.map((st, idx) => (
                    <li key={idx} className="leading-relaxed">{st}</li>
                  ))}
                </ol>
                <div className="pt-2 border-t border-[#1e2f38] text-xs text-[#9bb5c0] flex flex-wrap gap-x-4 gap-y-1">
                  <span>Drops: <strong className="text-[#f3d16c] font-medium">{activeEnemy.drops.join(' · ')}</strong></span>
                </div>
              </div>
            </div>
          )}

          {/* Combat Techniques Section */}
          <section className="space-y-3 pt-4 border-t border-[#20323c]">
            <h3 className="text-sm font-semibold text-[#e6eff2]">
              Técnicas Fundamentais de Combate ({controllerLayout === 'dualsense' ? 'DualSense' : controllerLayout === 'xbox' ? 'Xbox' : 'Nintendo Switch'})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {COMBAT_TECHNIQUES.map((tech) => {
                const input =
                  controllerLayout === 'dualsense'
                    ? tech.inputsDualSense
                    : controllerLayout === 'xbox'
                      ? tech.inputsXbox
                      : tech.inputsSwitch;
                return (
                  <div key={tech.id} className="p-4 rounded bg-[#0e171c] border border-[#20323c] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold text-[#e6eff2]">{tech.namePt}</h4>
                      <span className="font-mono-tabular text-[11px] text-[#2dd4bf] shrink-0">
                        {input}
                      </span>
                    </div>
                    <p className="text-xs text-[#b8cfd8] leading-relaxed">{tech.summary}</p>
                    <p className="text-[11px] text-[#f3d16c]">Timing: {tech.timingCue}</p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};

interface GuidesViewProps {
  profile: PlayerProfile;
  spoilers: SpoilerSettings;
  focusedId?: string | null;
  onUpdateProfile: (updater: (p: PlayerProfile) => PlayerProfile) => void;
  onRevealSpoiler: (id: string) => void;
  onJumpToMap: (coords: Coordinates3D, layer: MapLayer, label: string) => void;
}

export const GuidesView: React.FC<GuidesViewProps> = ({
  profile,
  spoilers,
  focusedId,
  onUpdateProfile,
  onRevealSpoiler,
  onJumpToMap,
}) => {
  const [selectedQuestId, setSelectedQuestId] = useState<string>(
    GUIDE_QUESTS.some((q) => q.id === focusedId) ? (focusedId as string) : GUIDE_QUESTS[0].id
  );
  const [showAtlasDiagrams, setShowAtlasDiagrams] = useState<boolean>(false);

  const activeQuest = GUIDE_QUESTS.find((q) => q.id === selectedQuestId) ?? GUIDE_QUESTS[0];
  const isMasked =
    !spoilers.revealedIds.includes(activeQuest.id) &&
    (activeQuest.spoilerLevel > spoilers.level ||
      Boolean(activeQuest.spoilerTopic && spoilers.maskedTopics[activeQuest.spoilerTopic]));

  const toggleStep = (stepId: string) => {
    onUpdateProfile((p) => ({
      ...p,
      completedQuestSteps: {
        ...p.completedQuestSteps,
        [stepId]: !p.completedQuestSteps[stepId],
      },
    }));
  };

  return (
    <div className="h-full flex flex-col bg-[#0b1114] overflow-hidden">
      <TotkModuleBanner
        title="Guia Interativo de Missões, Templos & Roteiro de 9 Fases"
        subtitle="Capítulos originais do guia em português convertidos em passos marcáveis, conectados ao mapa e protegidos contra spoilers."
        artSrc={MODULE_HERO_ART.guides}
        artPosition="center 30%"
        icon={<BookOpen className="w-5 h-5 text-[#f3d16c]" />}
        actions={
          <button
            type="button"
            onClick={() => setShowAtlasDiagrams((v) => !v)}
            className="px-3.5 py-1.5 rounded bg-[#0d181d]/90 border border-[#2c444f] text-xs font-medium text-[#2dd4bf] hover:border-[#2dd4bf] whitespace-nowrap"
          >
            {showAtlasDiagrams ? 'Voltar às Missões' : 'Ver Mapa do Roteiro & Camadas'}
          </button>
        }
      />

      {showAtlasDiagrams ? (
        <div className="flex-1 overflow-y-auto p-6">
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-4 rounded bg-[#10191e] border border-[#20323c] space-y-3">
              <h2 className="text-sm font-semibold text-[#e6eff2]">
                Roteiro Recomendado (Cap. 8 do Guia Original)
              </h2>
              <SafeImage
                src="/assets/guide/map_route.jpg"
                alt="Mapa do roteiro recomendado de 9 fases em Hyrule"
                className="w-full h-auto rounded border border-[#243740]"
              />
              <p className="text-xs text-[#8da9b5]">
                Ordem sugerida: 1. Base & Planador → 2. Vento (Tulin) → 3. Autobuild & Purah Pad → 4. Fogo (Yunobo) → 5. Água (Sidon) → 6. Raio (Riju) → 7. Espírito & Espada Mestra → 8. Confronto Final.
              </p>
            </div>
            <div className="p-4 rounded bg-[#10191e] border border-[#20323c] space-y-3">
              <h2 className="text-sm font-semibold text-[#e6eff2]">
                Regra do Espelho — As Três Camadas de Hyrule (Cap. 6)
              </h2>
              <SafeImage
                src="/assets/guide/layers_diagram.jpg"
                alt="Corte esquemático das três camadas de Hyrule: Céu, Superfície e Profundezas"
                className="w-full h-auto rounded border border-[#243740]"
              />
              <p className="text-xs text-[#8da9b5] leading-relaxed">
                Cada um dos 120 santuários da Superfície possui uma Raiz de Luz (Lightroot) exatamente abaixo com o nome soletrado ao contrário. Montanhas acima viram vales embaixo; rios e lagos da superfície viram paredões intransponíveis nas Profundezas.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
          <div className="w-full lg:w-88 shrink-0 max-h-52 lg:max-h-none border-b lg:border-b-0 lg:border-r border-[#20323c] overflow-y-auto divide-y divide-[#1a2931]">
            {GUIDE_QUESTS.map((q) => {
              const doneSteps = q.steps.filter((s) => profile.completedQuestSteps[s.id]).length;
              const selected = q.id === activeQuest.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSelectedQuestId(q.id)}
                  className={`w-full text-left px-4 py-3 flex items-center gap-3 transition-colors ${
                    selected ? 'bg-[#14232a]' : 'hover:bg-[#101a1f]'
                  }`}
                >
                  <SafeImage
                    src={QUEST_ART[q.id] ?? MODULE_HERO_ART.guides}
                    alt={q.titlePt}
                    className="w-11 h-11 rounded object-cover border border-[#2c444f] shrink-0 bg-[#0d171c]"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-[#2dd4bf] truncate">{q.chapterRef}</p>
                    <h2 className="text-sm font-semibold text-[#e6eff2] mt-0.5 truncate">{q.titlePt}</h2>
                    <p className="text-xs text-[#7c9aa6] font-mono-tabular mt-0.5">
                      {doneSteps}/{q.steps.length} etapas · {q.region}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex-1 lg:overflow-y-auto p-4 md:p-6 space-y-5">
            {isMasked ? (
              <div className="p-5 rounded bg-[#10191e] border border-[#2c3f49] max-w-lg space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#f3d16c]">
                  <EyeOff className="w-4 h-4" />
                  Capítulo protegido contra spoilers de história
                </div>
                <p className="text-xs text-[#9bb5c0]">
                  Ative a revelação individual abaixo quando quiser consultar as etapas deste guia.
                </p>
                <button
                  type="button"
                  onClick={() => onRevealSpoiler(activeQuest.id)}
                  className="px-3.5 py-2 rounded bg-[#1a343c] text-[#2dd4bf] text-xs font-medium hover:bg-[#224550] flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Revelar este capítulo
                </button>
              </div>
            ) : (
              <>
                <div className="flex flex-col md:flex-row items-start gap-5">
                  <div className="w-full md:w-52 h-36 rounded overflow-hidden border border-[#d4af37]/35 bg-[#0d171c] shrink-0">
                    <SafeImage
                      src={QUEST_ART[activeQuest.id] ?? MODULE_HERO_ART.guides}
                      alt={activeQuest.titlePt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs text-[#2dd4bf]">
                          {activeQuest.chapterRef} · NPC: {activeQuest.npc}
                        </p>
                        <h2 className="font-display text-xl md:text-2xl font-bold text-[#e6eff2]">
                          {activeQuest.titlePt}
                        </h2>
                        <p className="text-xs text-[#8da9b5]">
                          {activeQuest.titleEn} · Pré-requisitos: {activeQuest.prerequisites.join(', ')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onJumpToMap(activeQuest.coords, activeQuest.layer, activeQuest.titlePt)
                        }
                        className="px-3.5 py-2 rounded bg-[#162a32] text-[#2dd4bf] text-xs font-medium hover:bg-[#1e3944] flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        Abrir no mapa ({formatCoords(activeQuest.coords)})
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded bg-[#0e171c] border border-[#20323c]">
                    <p className="font-semibold text-[#95b1bd] mb-1">Equipamento Recomendado</p>
                    <p className="text-[#d6e5ea]">{activeQuest.recommendedGear.join(' · ')}</p>
                  </div>
                  <div className="p-3.5 rounded bg-[#0e171c] border border-[#20323c]">
                    <p className="font-semibold text-[#f3d16c] mb-1">Recompensas</p>
                    <p className="text-[#d6e5ea]">{activeQuest.rewards.join(' · ')}</p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-[#e6eff2]">
                    Checklist Interativo de Etapas
                  </h3>
                  <div className="space-y-2">
                    {activeQuest.steps.map((step, idx) => {
                      const checked = Boolean(profile.completedQuestSteps[step.id]);
                      return (
                        <label
                          key={step.id}
                          className={`flex items-start gap-3 p-3.5 rounded border cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#0f221d] border-[#2dd4bf]/40 text-[#9fc7bc]'
                              : 'bg-[#0e171c] border-[#20323c] text-[#e6eff2] hover:border-[#2e4856]'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStep(step.id)}
                            className="mt-0.5 accent-[#2dd4bf] shrink-0"
                          />
                          <span className={`text-xs leading-relaxed ${checked ? 'line-through' : ''}`}>
                            <strong className="font-mono-tabular mr-1.5">{idx + 1}.</strong>
                            {step.text}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
