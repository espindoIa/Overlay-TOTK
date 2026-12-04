import React from 'react';
import {
  Compass,
  Expand,
  Map as MapIcon,
  Search,
  Swords,
  Target,
} from 'lucide-react';
import { ARMOR_SETS } from '../data/armor';
import { CURATED_RECIPES } from '../data/cooking';
import { ZONAI_BLUEPRINTS } from '../data/zonaiAndFarming';
import {
  AppModuleId,
  OverlaySettings,
  OverlayViewMode,
  PlayerProfile,
} from '../types/totk';
import {
  calculateCompletionMetrics,
  formatCoords,
  generateContextualRecommendations,
} from '../utils/totkEngine';

interface CompactOverlayHudProps {
  profile: PlayerProfile;
  overlay: OverlaySettings;
  onChangeViewMode: (mode: OverlayViewMode) => void;
  onOpenQuickSearch: () => void;
  onNavigateExpanded: (module: AppModuleId, targetId?: string) => void;
}

export const CompactOverlayHud: React.FC<CompactOverlayHudProps> = ({
  profile,
  overlay,
  onChangeViewMode,
  onOpenQuickSearch,
  onNavigateExpanded,
}) => {
  const metrics = calculateCompletionMetrics(profile);
  const topRecommendations = generateContextualRecommendations(profile).slice(0, 3);
  const favArmor = ARMOR_SETS.find((a) => profile.favorites.includes(a.id)) ?? ARMOR_SETS[1];
  const favRecipe = CURATED_RECIPES.find((r) => profile.favorites.includes(r.id)) ?? CURATED_RECIPES[0];
  const favBuild = ZONAI_BLUEPRINTS.find((b) => profile.favorites.includes(b.id)) ?? ZONAI_BLUEPRINTS[0];

  return (
    <div
      data-testid="compact-overlay-hud"
      className="h-full w-full relative flex items-start justify-end p-4 bg-[#070c0f]/75"
    >
      {/* Left translucent gameplay safe zone indicator */}
      <div className="flex-1 h-full flex items-end p-4 pointer-events-none select-none">
        <div className="max-w-md space-y-1 text-xs text-[#7c9aa6]">
          <p className="font-display text-sm text-[#e6eff2]">
            Modo Compacto — Área Livre para o Emulador (Yuzu / Ryujinx)
          </p>
          <p>
            No Windows 11 (Tauri), esta área permanece 100% transparente sobre a janela do jogo. Use <span className="font-mono-tabular text-[#2dd4bf]">Alt+T</span> para alternar click-through e <span className="font-mono-tabular text-[#2dd4bf]">Ctrl+K</span> para Consulta Rápida.
          </p>
        </div>
      </div>

      {/* Compact Right-Docked Purah Pad Panel */}
      <aside
        aria-label="HUD Compacto do Overlay"
        style={{ opacity: overlay.opacity }}
        className="w-80 max-h-full overflow-y-auto bg-[#0c1418]/96 border border-[#28404b] rounded-md flex flex-col divide-y divide-[#1d2e37] shadow-2xl"
      >
        <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
          <div>
            <p className="font-display text-xs font-bold text-[#e6eff2] tracking-wide">
              PURAH PAD · COMPACTO
            </p>
            <p className="font-mono-tabular text-[11px] text-[#2dd4bf]">
              {profile.currentRegion} · {formatCoords(profile.playerCoords)}
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onOpenQuickSearch}
              aria-label="Consulta rápida"
              className="p-1.5 rounded bg-[#14232b] text-[#2dd4bf] hover:bg-[#1d3440]"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('minimap')}
              aria-label="Alternar para Minimapa"
              className="p-1.5 rounded bg-[#14232b] text-[#9bb5c0] hover:text-[#e6eff2]"
            >
              <MapIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('expanded')}
              aria-label="Expandir interface completa"
              className="p-1.5 rounded bg-[#14232b] text-[#f3d16c] hover:bg-[#233223]"
            >
              <Expand className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Live Status Strip */}
        <div className="px-3.5 py-2.5 grid grid-cols-3 gap-2 text-center bg-[#091014]">
          <div>
            <p className="text-[10px] text-[#7c9aa6]">Santuários</p>
            <p className="font-mono-tabular text-xs font-semibold text-[#2dd4bf]">
              {metrics.shrinesDone}/152
            </p>
          </div>
          <div>
            <p className="text-[10px] text-[#7c9aa6]">Raízes</p>
            <p className="font-mono-tabular text-xs font-semibold text-[#a78bfa]">
              {metrics.lightrootsDone}/120
            </p>
          </div>
          <div>
            <p className="text-[10px] text-[#7c9aa6]">Mapa Oficial</p>
            <p className="font-mono-tabular text-xs font-semibold text-[#f3d16c]">
              {metrics.officialMapPercent.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Active Objectives */}
        <div className="p-3.5 space-y-2">
          <p className="text-[11px] font-semibold text-[#95b1bd] flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5 text-[#2dd4bf]" />
            Próximos Objetivos ({profile.sessionMinutes} min)
          </p>
          <div className="space-y-1.5">
            {topRecommendations.map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => onNavigateExpanded(rec.actionModule, rec.targetId)}
                className="w-full text-left px-2.5 py-2 rounded bg-[#101c22] hover:bg-[#172830] border border-[#1d2f38] transition-colors"
              >
                <p className="text-xs font-medium text-[#e6eff2] leading-snug">{rec.title}</p>
                <p className="text-[11px] text-[#7c9aa6] font-mono-tabular mt-0.5">
                  ~{rec.estimatedMinutes} min
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Active Route Snapshot */}
        {profile.activeRoute.length > 0 && (
          <div className="p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold text-[#95b1bd] flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-[#f3d16c]" />
                Rota Ativa ({profile.activeRoute.length})
              </p>
              <button
                type="button"
                onClick={() => onChangeViewMode('map')}
                className="text-[11px] text-[#2dd4bf] hover:underline"
              >
                Abrir Mapa
              </button>
            </div>
            {profile.activeRoute.slice(0, 3).map((wp, idx) => (
              <div key={wp.id} className="text-xs flex items-center justify-between text-[#cde0e7]">
                <span className="truncate pr-2">
                  {idx + 1}. {wp.namePt}
                </span>
                <span className="font-mono-tabular text-[11px] text-[#7c9aa6] shrink-0">
                  {wp.coords.x}, {wp.coords.y}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Quick Favorites */}
        <div className="p-3.5 space-y-2">
          <p className="text-[11px] font-semibold text-[#95b1bd]">Favoritos Rápidos</p>
          <div className="space-y-1.5 text-xs">
            <button
              type="button"
              onClick={() => onNavigateExpanded('armor', favArmor.id)}
              className="w-full text-left px-2.5 py-1.5 rounded bg-[#101c22] hover:bg-[#172830] flex items-center justify-between gap-2"
            >
              <span className="text-[#e6eff2] truncate min-w-0">{favArmor.namePt}</span>
              <span className="text-[#7c9aa6] shrink-0 text-[11px]">Armadura</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateExpanded('cooking', favRecipe.id)}
              className="w-full text-left px-2.5 py-1.5 rounded bg-[#101c22] hover:bg-[#172830] flex justify-between gap-2"
            >
              <span className="text-[#e6eff2] truncate">{favRecipe.namePt}</span>
              <span className="text-[#2dd4bf] shrink-0">Culinária</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateExpanded('zonai', favBuild.id)}
              className="w-full text-left px-2.5 py-1.5 rounded bg-[#101c22] hover:bg-[#172830] flex justify-between gap-2"
            >
              <span className="text-[#e6eff2] truncate">{favBuild.namePt}</span>
              <span className="font-mono-tabular text-[#f3d16c] shrink-0">
                {favBuild.autobuildZonaiteCost} Zon.
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateExpanded('combat')}
              className="w-full text-left px-2.5 py-1.5 rounded bg-[#101c22] hover:bg-[#172830] flex items-center justify-between gap-2 text-[#fda4af]"
            >
              <span className="flex items-center gap-1.5">
                <Swords className="w-3.5 h-3.5" />
                Cartão Tático de Combate
              </span>
              <span className="text-[11px] text-[#7c9aa6]">Abrir</span>
            </button>
          </div>
        </div>
      </aside>
    </div>
  );
};
