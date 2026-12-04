import React, { useMemo, useState } from 'react';
import { AlertTriangle, MapPin } from 'lucide-react';
import { FARMING_ART, MODULE_HERO_ART, ZONAI_BLUEPRINT_ART } from '../data/totkVisuals';
import { FARMING_STRATEGIES, PRESERVATION_ALERTS, ZONAI_BLUEPRINTS, ZONAI_DEVICES } from '../data/zonaiAndFarming';
import { Coordinates3D, MapLayer, PlayerProfile } from '../types/totk';
import { SafeImage } from './SafeImage';
import { RupeeIcon, TotkModuleBanner, ZonaiBatteryIcon } from './TotkIcons';

interface ZonaiViewProps {
  profile: PlayerProfile;
  onUpdateProfile: (updater: (p: PlayerProfile) => PlayerProfile) => void;
  onJumpToMap: (coords: Coordinates3D, layer: MapLayer, label: string) => void;
}

export const ZonaiView: React.FC<ZonaiViewProps> = ({
  profile,
  onUpdateProfile,
  onJumpToMap,
}) => {
  const [tab, setTab] = useState<'blueprints' | 'devices'>('blueprints');
  const [onlyBuildable, setOnlyBuildable] = useState<boolean>(false);

  const blueprints = useMemo(() => {
    return ZONAI_BLUEPRINTS.filter((bp) => {
      if (!onlyBuildable) return true;
      return bp.parts.every((part) => (profile.inventory[part.deviceId] ?? 0) >= part.qty);
    });
  }, [onlyBuildable, profile.inventory]);

  return (
    <div className="h-full flex flex-col bg-[#0b1114] overflow-hidden">
      <TotkModuleBanner
        title="Oficina Zonai — Artefatos, Dispensadores & Projetos"
        subtitle="Construções econômicas e avançadas com custo real de Autobuild, consumo de bateria e filtro por cápsulas disponíveis."
        artSrc={MODULE_HERO_ART.zonai}
        artPosition="center 35%"
        icon={<ZonaiBatteryIcon className="w-5 h-5" />}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {tab === 'blueprints' && (
              <label className="flex items-center gap-1.5 text-xs text-[#c8dce3] cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyBuildable}
                  onChange={(e) => setOnlyBuildable(e.target.checked)}
                  className="accent-[#2dd4bf]"
                />
                Filtrar pelo meu inventário
              </label>
            )}
            <div className="flex items-center p-0.5 rounded bg-[#0d181d]/90 border border-[#2c444f]">
              <button
                type="button"
                onClick={() => setTab('blueprints')}
                className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap ${
                  tab === 'blueprints' ? 'bg-[#2dd4bf] text-[#081316]' : 'text-[#a9c2cc]'
                }`}
              >
                Projetos ({ZONAI_BLUEPRINTS.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('devices')}
                className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap ${
                  tab === 'devices' ? 'bg-[#2dd4bf] text-[#081316]' : 'text-[#a9c2cc]'
                }`}
              >
                Artefatos & Dispensadores
              </button>
            </div>
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto p-6">
        {tab === 'blueprints' ? (
          <div className="max-w-6xl mx-auto space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {blueprints.map((bp) => {
                const canBuildNow = bp.parts.every(
                  (part) => (profile.inventory[part.deviceId] ?? 0) >= part.qty
                );
                return (
                  <article
                    key={bp.id}
                    className="p-5 rounded bg-[#0e171c] border border-[#20323c] space-y-4 flex flex-col"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-[#2dd4bf]">
                          Autobuild: {bp.autobuildZonaiteCost} Zonaite · {canBuildNow ? 'Pronto para montar' : 'Faltam cápsulas'}
                        </p>
                        <h2 className="text-base font-semibold text-[#e6eff2] mt-0.5">{bp.namePt}</h2>
                        <p className="text-xs text-[#7c9aa6] font-mono-tabular mt-0.5 inline-flex items-center gap-1">
                          <ZonaiBatteryIcon className="w-3.5 h-3.5" />
                          {bp.batteryDrainPerMin}
                        </p>
                      </div>
                    </div>

                    <SafeImage
                      src={ZONAI_BLUEPRINT_ART[bp.id] ?? bp.image ?? MODULE_HERO_ART.zonai}
                      alt={bp.namePt}
                      className={`w-full h-44 rounded border border-[#243740] ${
                        bp.id === 'bp-hoverbike' ? 'object-contain bg-[#f7f4ec]' : 'object-cover bg-[#0a1317]'
                      }`}
                    />

                    <div className="text-xs space-y-1">
                      <p className="font-semibold text-[#95b1bd]">Peças necessárias</p>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono-tabular">
                        {bp.parts.map((part) => {
                          const owned = profile.inventory[part.deviceId] ?? 0;
                          return (
                            <span
                              key={part.deviceId}
                              className={owned >= part.qty ? 'text-[#2dd4bf]' : 'text-[#fbbf24]'}
                            >
                              {part.qty}× {part.namePt} (estoque: {owned})
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <ol className="text-xs text-[#c7dce3] space-y-1.5 list-decimal list-inside">
                      {bp.assemblySteps.map((st, idx) => (
                        <li key={idx} className="leading-relaxed">{st}</li>
                      ))}
                    </ol>

                    <p className="text-xs text-[#f3d16c] pt-2 border-t border-[#1e2f38]">
                      Orientação: {bp.partOrientationTip}
                    </p>
                    <p className="text-[11px] text-[#8da9b5]">
                      Alternativa econômica: {bp.economicAlternative}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="max-w-6xl mx-auto overflow-x-auto border border-[#20323c] rounded">
            <table className="w-full text-xs">
              <thead className="bg-[#10191e] text-[#8da9b5] border-b border-[#20323c]">
                <tr>
                  <th className="text-left px-3 py-2.5 font-medium">Artefato Zonai</th>
                  <th className="text-left px-3 py-2.5 font-medium">Função & Uso</th>
                  <th className="text-left px-3 py-2.5 font-medium">Consumo</th>
                  <th className="text-right px-3 py-2.5 font-medium">Minhas Cápsulas</th>
                  <th className="text-right px-3 py-2.5 font-medium">Dispensador no Mapa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1a2931] bg-[#0d1519]">
                {ZONAI_DEVICES.map((dev) => (
                  <tr key={dev.id} className="hover:bg-[#111d23]">
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-[#e6eff2]">{dev.namePt}</div>
                      <div className="text-[11px] text-[#7c9aa6]">{dev.nameEn}</div>
                    </td>
                    <td className="px-3 py-2.5 max-w-md">
                      <div className="text-[#d6e5ea]">{dev.functionPt}</div>
                      <div className="text-[11px] text-[#7c9aa6] mt-0.5">
                        Limitação: {dev.limitations}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-[#9bb5c0]">{dev.energyNote}</td>
                    <td className="px-3 py-2.5 text-right">
                      <input
                        type="number"
                        min={0}
                        max={999}
                        aria-label={`Cápsulas de ${dev.namePt}`}
                        value={profile.inventory[dev.id] ?? 0}
                        onChange={(e) =>
                          onUpdateProfile((p) => ({
                            ...p,
                            inventory: { ...p.inventory, [dev.id]: Math.max(0, Number(e.target.value)) },
                          }))
                        }
                        className="w-16 text-right font-mono-tabular bg-[#0a1013] border border-[#243740] rounded px-2 py-1 text-[#e6eff2]"
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      {dev.dispensers[0] && (
                        <button
                          type="button"
                          onClick={() =>
                            onJumpToMap(
                              dev.dispensers[0].coords,
                              dev.dispensers[0].layer,
                              `Dispensador: ${dev.namePt}`
                            )
                          }
                          className="text-[#2dd4bf] hover:underline inline-flex items-center gap-1"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          {dev.dispensers[0].name}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

interface FarmingViewProps {
  profile: PlayerProfile;
  onUpdateProfile: (updater: (p: PlayerProfile) => PlayerProfile) => void;
  onJumpToMap: (coords: Coordinates3D, layer: MapLayer, label: string) => void;
}

export const FarmingView: React.FC<FarmingViewProps> = ({
  profile,
  onUpdateProfile,
  onJumpToMap,
}) => {
  const [filterType, setFilterType] = useState<string>('all');

  const routes = useMemo(
    () =>
      FARMING_STRATEGIES.filter(
        (f) => filterType === 'all' || f.resourceType === filterType
      ),
    [filterType]
  );

  return (
    <div className="h-full flex flex-col bg-[#0b1114] overflow-hidden">
      <TotkModuleBanner
        title="Farming, Recursos & Alertas de Preservação"
        subtitle="Rotinas de alto rendimento para rupias, bateria/Zonaite, flechas, culinária e dragões, com proteção contra venda de materiais raros."
        artSrc={MODULE_HERO_ART.farming}
        artPosition="center 35%"
        icon={<RupeeIcon className="w-5 h-5" />}
        actions={
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                ['all', 'Todos'],
                ['rupees', 'Rupias'],
                ['zonaite', 'Zonaite/Bateria'],
                ['arrows', 'Flechas'],
                ['cooking', 'Culinária'],
                ['dragons', 'Dragões'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilterType(id)}
                className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap ${
                  filterType === id ? 'bg-[#2dd4bf] text-[#081316]' : 'bg-[#0d181d]/90 border border-[#2c444f] text-[#c8dce3]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Farming Routes */}
          <div className="lg:col-span-8 space-y-4">
            {routes.map((r) => (
              <article
                key={r.id}
                className="p-5 rounded bg-[#0e171c] border border-[#20323c] space-y-3"
              >
                <div className="flex flex-col sm:flex-row items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <SafeImage
                      src={FARMING_ART[r.id] ?? MODULE_HERO_ART.farming}
                      alt={r.titlePt}
                      className="w-16 h-16 rounded object-cover border border-[#2c444f] shrink-0 bg-[#0a1317]"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-[#2dd4bf] font-mono-tabular">
                        {r.region} · Rendimento: {r.yieldEstimate}
                      </p>
                      <h2 className="text-base font-semibold text-[#e6eff2] mt-0.5">{r.titlePt}</h2>
                      <p className="text-xs text-[#7c9aa6] mt-0.5">
                        Reaparecimento: {r.respawn} · Requisitos: {r.requirements.join(', ')}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onJumpToMap(r.coords, r.layer, r.titlePt)}
                    className="px-3 py-1.5 rounded bg-[#162a32] text-[#2dd4bf] text-xs font-medium hover:bg-[#1e3944] flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    Ver no mapa
                  </button>
                </div>

                <ol className="text-xs text-[#c7dce3] space-y-1.5 list-decimal list-inside">
                  {r.routeSteps.map((s, idx) => (
                    <li key={idx} className="leading-relaxed">{s}</li>
                  ))}
                </ol>

                {r.preservationWarning && (
                  <p className="text-xs text-[#f3d16c] pt-2 border-t border-[#1e2f38]">
                    <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
                    {r.preservationWarning}
                  </p>
                )}
              </article>
            ))}
          </div>

          {/* Right: Preservation Alerts & Desired Materials List */}
          <div className="lg:col-span-4 space-y-5">
            <section className="p-4 rounded bg-[#10191e] border border-[#3a321d] space-y-3">
              <h2 className="text-sm font-semibold text-[#f3d16c] flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                NÃO VENDA — Materiais de Aprimoramento
              </h2>
              <p className="text-xs text-[#9bb5c0]">
                Ajuste seu estoque atual para acompanhar o que já está seguro para as Grandes Fadas.
              </p>
              <div className="divide-y divide-[#1f2e36]">
                {PRESERVATION_ALERTS.map((item) => {
                  const owned = profile.inventory[item.itemId] ?? 0;
                  const missing = Math.max(0, item.neededTotal - owned);
                  return (
                    <div key={item.itemId} className="py-2.5 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#e6eff2]">{item.namePt}</span>
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min={0}
                            max={999}
                            aria-label={`Estoque de ${item.namePt}`}
                            value={owned}
                            onChange={(e) =>
                              onUpdateProfile((p) => ({
                                ...p,
                                inventory: {
                                  ...p.inventory,
                                  [item.itemId]: Math.max(0, Number(e.target.value)),
                                },
                              }))
                            }
                            className="w-14 text-right font-mono-tabular text-xs bg-[#0a1013] border border-[#243740] rounded px-1.5 py-0.5 text-[#e6eff2]"
                          />
                          <span className="font-mono-tabular text-[11px] text-[#8da9b5]">
                            / {item.neededTotal}
                          </span>
                        </div>
                      </div>
                      <p className="text-[11px] text-[#8da9b5] leading-snug">{item.reason}</p>
                      <p className={`text-[11px] font-mono-tabular ${missing === 0 ? 'text-[#2dd4bf]' : 'text-[#fbbf24]'}`}>
                        {missing === 0 ? 'Meta de preservação atingida' : `Faltam ${missing} unidades`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};
