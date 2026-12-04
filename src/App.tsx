/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  Cpu,
  Flame,
  Gamepad2,
  Map as MapIcon,
  Menu,
  Minus,
  Pickaxe,
  Search,
  Settings,
  Shield,
  SlidersHorizontal,
  Swords,
  Target,
  X,
} from 'lucide-react';
import { MAP_POI_BY_ID } from './data/worldPois';
import {
  AppModuleId,
  Coordinates3D,
  MapLayer,
  MapPoi,
  OverlaySettings,
  OverlayViewMode,
  PlayerProfile,
  PoiCategory,
  SpoilerLevel,
  SpoilerSettings,
} from './types/totk';
import {
  createDefaultProfile,
  loadPersistedState,
  normalizeSavedState,
  savePersistedState,
} from './utils/storage';
import {
  calculateCompletionMetrics,
  guideMapReference,
  UniversalSearchResult,
} from './utils/totkEngine';
import { invokeNativeAutoDock, isTauriDesktopRuntime, listenOverlayEvent, nativeWindowAction } from './utils/tauriBridge';
import { HyruleMapView } from './components/HyruleMapView';
import { ArmorEncyclopediaView } from './components/ArmorEncyclopediaView';
import { WeaponsAndFusionView } from './components/WeaponsAndFusionView';
import { CookingCalculatorView } from './components/CookingCalculatorView';
import { CombatView, GuidesView } from './components/CombatAndGuidesView';
import { FarmingView, ZonaiView } from './components/ZonaiAndFarmingView';
import {
  OverlaySettingsView,
  ProgressAssistantView,
} from './components/ProgressAndSettingsView';
import { QuickSearchModal } from './components/QuickSearchModal';
import { CompactOverlayHud } from './components/CompactOverlayHud';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { LightrootIcon, PurahPadCrest, ShrineIcon } from './components/TotkIcons';

const NAV_ITEMS: { id: AppModuleId; label: string; shortLabel: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'map', label: 'Mapa de Hyrule', shortLabel: 'Mapa', icon: MapIcon },
  { id: 'armor', label: 'Armaduras', shortLabel: 'Armaduras', icon: Shield },
  { id: 'weapons', label: 'Armas & Fusão', shortLabel: 'Fusão', icon: Swords },
  { id: 'cooking', label: 'Culinária & Elixires', shortLabel: 'Culinária', icon: Flame },
  { id: 'combat', label: 'Combate & Chefes', shortLabel: 'Combate', icon: Target },
  { id: 'guides', label: 'Missões & Templos', shortLabel: 'Missões', icon: BookOpen },
  { id: 'zonai', label: 'Oficina Zonai', shortLabel: 'Zonai', icon: Cpu },
  { id: 'farming', label: 'Farming & Preservação', shortLabel: 'Farming', icon: Pickaxe },
  { id: 'progress', label: 'Progresso 100%', shortLabel: 'Progresso', icon: Compass },
  { id: 'settings', label: 'Overlay & Offline', shortLabel: 'Config.', icon: Settings },
];

const MOBILE_PRIMARY_TABS: AppModuleId[] = ['map', 'armor', 'weapons', 'cooking'];

const VIEW_MODES: { id: OverlayViewMode; label: string }[] = [
  { id: 'expanded', label: 'Expandido' },
  { id: 'compact', label: 'Compacto' },
  { id: 'map', label: 'Mapa' },
  { id: 'minimap', label: 'Minimapa' },
  { id: 'second_monitor', label: 'Painel duplo' },
];

export default function App() {
  const native = isTauriDesktopRuntime();
  const initial = useMemo(() => loadPersistedState(), []);

  const [profiles, setProfiles] = useState<PlayerProfile[]>(initial.profiles);
  const [activeProfileId, setActiveProfileId] = useState<string>(initial.activeProfileId);
  const [spoilers, setSpoilers] = useState<SpoilerSettings>(initial.spoilers);
  const [overlay, setOverlay] = useState<OverlaySettings>(() => ({ ...initial.overlay, clickThroughPreview: false }));

  const [activeModule, setActiveModule] = useState<AppModuleId>('map');
  const [focusedPoint, setFocusedPoint] = useState<MapPoi | null>(null);
  const [focusedEntityId, setFocusedEntityId] = useState<string | null>(null);
  const [quickSearchOpen, setQuickSearchOpen] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [gamepadName, setGamepadName] = useState<string | null>(null);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) ?? profiles[0],
    [profiles, activeProfileId]
  );

  const metrics = useMemo(() => calculateCompletionMetrics(activeProfile), [activeProfile]);

  // Persist profiles, spoilers, and overlay preferences automatically
  useEffect(() => {
    savePersistedState({
      profiles,
      activeProfileId,
      spoilers,
      overlay,
    });
  }, [profiles, activeProfileId, spoilers, overlay]);

  const updateActiveProfile = useCallback(
    (updater: (p: PlayerProfile) => PlayerProfile) => {
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === activeProfileId
            ? { ...updater(p), updatedAt: new Date().toISOString() }
            : p
        )
      );
    },
    [activeProfileId]
  );

  const handleRevealSpoiler = useCallback((id: string) => {
    setSpoilers((s) =>
      s.revealedIds.includes(id) ? s : { ...s, revealedIds: [...s.revealedIds, id] }
    );
  }, []);

  const handleSaveCustomPreset = useCallback(
    (name: string, categories: PoiCategory[], hideCompleted: boolean) => {
      setOverlay((o) => ({
        ...o,
        customPresets: [
          ...o.customPresets,
          {
            id: `custom-${Date.now()}`,
            name,
            categories,
            layers: ['surface', 'sky', 'depths'],
            hideCompleted,
            maxSpoilerLevel: spoilers.level,
          },
        ],
      }));
    },
    [spoilers.level]
  );

  const handleJumpToMap = useCallback(
    (coords: Coordinates3D, layer: MapLayer, label: string, poiId?: string) => {
      const point = poiId ? MAP_POI_BY_ID.get(poiId) : undefined;
      setFocusedPoint({ ...(point ?? guideMapReference(coords, layer, label)) });
      setMobileMenuOpen(false);
      setActiveModule('map');
      setOverlay(o => (o.viewMode === 'compact' || o.viewMode === 'minimap')
        ? { ...o, viewMode: 'map' } : o);
    }, []
  );

  const handleNavigate = useCallback(
    (module: AppModuleId, targetId?: string) => {
      if (module === 'map' && targetId) {
        const point = MAP_POI_BY_ID.get(targetId);
        if (point) setFocusedPoint({ ...point });
      } else if (targetId) {
        setFocusedEntityId(targetId);
      }
      setActiveModule(module);
      setMobileMenuOpen(false);
      setOverlay(o => {
        if (module === 'map' && (o.viewMode === 'compact' || o.viewMode === 'minimap'))
          return { ...o, viewMode: 'map' };
        if (o.viewMode === 'compact' || o.viewMode === 'minimap' || (o.viewMode === 'map' && module !== 'map'))
          return { ...o, viewMode: 'expanded' };
        return o;
      });
    }, []
  );

  const handleQuickSearchSelect = useCallback(
    (result: UniversalSearchResult) => {
      handleNavigate(result.module, result.targetId);
    },
    [handleNavigate]
  );

  useEffect(() => {
    if (!native) return;
    const cleanup = [
      listenOverlayEvent('overlay://click-through-changed', enabled => setOverlay(o => ({ ...o, clickThroughPreview: enabled }))),
      listenOverlayEvent('overlay://open-quick-search', () => setQuickSearchOpen(true)),
      listenOverlayEvent('overlay://toggle-map-mode', () => setOverlay(o => ({
        ...o, viewMode: o.viewMode === 'minimap' ? 'expanded' : 'minimap',
      }))),
    ];
    return () => cleanup.forEach(stop => stop());
  }, [native]);

  useEffect(() => {
    if (native) void invokeNativeAutoDock(
      overlay.detectEmulator !== 'manual' && overlay.viewMode !== 'second_monitor',
      overlay.detectEmulator
    );
  }, [native, overlay.detectEmulator, overlay.viewMode]);

  // Browser shortcuts remain local. Registered Tauri shortcuts have one handler.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.repeat && !e.altKey && !e.shiftKey && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickSearchOpen((v) => !v);
        return;
      }
      if (!native && !e.repeat && e.altKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setOverlay((o) => ({
          ...o,
          viewMode: o.viewMode === 'minimap' ? 'expanded' : 'minimap',
        }));
        return;
      }
      if (!native && !e.repeat && e.altKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        setOverlay((o) => {
          const next = !o.clickThroughPreview;
          return { ...o, clickThroughPreview: next };
        });
        return;
      }
      if (e.key === 'Escape') {
        if (quickSearchOpen) {
          e.preventDefault();
          setQuickSearchOpen(false);
        } else if (mobileMenuOpen) {
          e.preventDefault();
          setMobileMenuOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickSearchOpen, mobileMenuOpen, native]);

  // Gamepad API detection (DualSense / Xbox / Switch Pro)
  useEffect(() => {
    const onConnect = (e: GamepadEvent) => setGamepadName(e.gamepad.id);
    const onDisconnect = () => setGamepadName(null);
    window.addEventListener('gamepadconnected', onConnect);
    window.addEventListener('gamepaddisconnected', onDisconnect);
    const pads = navigator.getGamepads?.();
    if (pads) {
      const active = Array.from(pads).find(Boolean);
      if (active) setGamepadName(active.id);
    }
    return () => {
      window.removeEventListener('gamepadconnected', onConnect);
      window.removeEventListener('gamepaddisconnected', onDisconnect);
    };
  }, []);

  const handleCreateProfile = (name: string) => {
    const created = createDefaultProfile(name);
    setProfiles((prev) => [...prev, created]);
    setActiveProfileId(created.id);
  };

  const handleExportBackup = () => {
    const payload = JSON.stringify(
      { version: '1.0.0', exportedAt: new Date().toISOString(), profiles, activeProfileId, spoilers, overlay },
      null,
      2
    );
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `purah-pad-totk-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (rawJson: string): boolean => {
    try {
      const restored = normalizeSavedState(JSON.parse(rawJson));
      if (!restored) return false;
      setProfiles(restored.profiles);
      setActiveProfileId(restored.activeProfileId);
      setSpoilers(restored.spoilers);
      setOverlay(restored.overlay);
      return true;
    } catch {
      return false;
    }
  };

  const renderActiveModule = (moduleOverride?: AppModuleId) => {
    const mod = moduleOverride ?? activeModule;
    switch (mod) {
      case 'map':
        return (
          <HyruleMapView
            profile={activeProfile}
            spoilers={spoilers}
            overlay={overlay}
            focusedPoint={focusedPoint}
            onUpdateProfile={updateActiveProfile}
            onRevealSpoiler={handleRevealSpoiler}
            onSaveCustomPreset={handleSaveCustomPreset}
          />
        );
      case 'armor':
        return (
          <ArmorEncyclopediaView
            profile={activeProfile}
            focusedId={focusedEntityId}
            onUpdateProfile={updateActiveProfile}
            onJumpToMap={handleJumpToMap}
          />
        );
      case 'weapons':
        return (
          <WeaponsAndFusionView
            focusedId={focusedEntityId}
            onJumpToMap={handleJumpToMap}
          />
        );
      case 'cooking':
        return (
          <CookingCalculatorView
            profile={activeProfile}
            onUpdateProfile={updateActiveProfile}
            onJumpToMap={handleJumpToMap}
          />
        );
      case 'combat':
        return (
          <CombatView
            spoilers={spoilers}
            focusedId={focusedEntityId}
            onRevealSpoiler={handleRevealSpoiler}
            onJumpToMap={handleJumpToMap}
          />
        );
      case 'guides':
        return (
          <GuidesView
            profile={activeProfile}
            spoilers={spoilers}
            focusedId={focusedEntityId}
            onUpdateProfile={updateActiveProfile}
            onRevealSpoiler={handleRevealSpoiler}
            onJumpToMap={handleJumpToMap}
          />
        );
      case 'zonai':
        return (
          <ZonaiView
            profile={activeProfile}
            onUpdateProfile={updateActiveProfile}
            onJumpToMap={handleJumpToMap}
          />
        );
      case 'farming':
        return (
          <FarmingView
            profile={activeProfile}
            onUpdateProfile={updateActiveProfile}
            onJumpToMap={handleJumpToMap}
          />
        );
      case 'progress':
        return (
          <ProgressAssistantView
            profile={activeProfile}
            profiles={profiles}
            onSelectProfile={setActiveProfileId}
            onCreateProfile={handleCreateProfile}
            onUpdateProfile={updateActiveProfile}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onNavigate={handleNavigate}
          />
        );
      case 'settings':
        return (
          <OverlaySettingsView
            overlay={overlay}
            spoilers={spoilers}
            gamepadName={gamepadName}
            onUpdateOverlay={setOverlay}
            onUpdateSpoilers={setSpoilers}
          />
        );
    }
  };

  const transparentMinimap = native && overlay.viewMode === 'minimap';
  useEffect(() => {
    document.documentElement.classList.toggle('native-minimap', transparentMinimap);
    return () => document.documentElement.classList.remove('native-minimap');
  }, [transparentMinimap]);

  const isSecondaryMobileActive = !MOBILE_PRIMARY_TABS.includes(activeModule);

  return (
    <div
      className={`w-full overflow-hidden flex flex-col text-[#e6eff2] ${transparentMinimap ? 'bg-transparent' : 'bg-[#0b1114]'} ${
        overlay.clickThroughPreview ? 'ring-2 ring-inset ring-[#d4af37]' : ''
      }`}
      style={{ opacity: overlay.opacity, zoom: overlay.uiScale, height: `${100 / overlay.uiScale}dvh` }}
    >
      {/* Top Command Header (Clean & Compact on Smartphones, Full Overlay Bar on Desktop) */}
      <header className="h-12 shrink-0 px-3 md:px-4 bg-[#0d161b] border-b border-[#253a43] flex items-center justify-between gap-2 md:gap-3 pt-[env(safe-area-inset-top)] relative">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-[#d4af37]/40 via-[#2dd4bf]/30 to-transparent pointer-events-none"
        />
        <div data-tauri-drag-region={native ? true : undefined} className="flex items-center gap-2.5 min-w-0">
          <PurahPadCrest className="w-6 h-6 shrink-0" />
          <span className="font-display text-sm font-bold tracking-wider text-[#f3efe2] whitespace-nowrap">
            PURAH PAD
          </span>
          <span className="text-[#354e5a] hidden sm:inline" aria-hidden="true">|</span>
          <span className="text-xs text-[#95b1bd] truncate hidden md:inline">
            Tears of the Kingdom · {activeProfile.name}
          </span>
          <div className="hidden xl:flex items-center gap-3 text-xs font-mono-tabular whitespace-nowrap pl-1">
            <span className="flex items-center gap-1 text-[#2dd4bf]">
              <ShrineIcon className="w-3.5 h-3.5" />
              {metrics.shrinesDone}/152
            </span>
            <span className="flex items-center gap-1 text-[#f3d16c]">
              <LightrootIcon className="w-3.5 h-3.5" />
              {metrics.lightrootsDone}/120
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
          {/* Quick Search Trigger */}
          <button
            type="button"
            onClick={() => setQuickSearchOpen(true)}
            data-testid="quick-search-button"
            aria-label="Consulta Rápida"
            className="flex items-center gap-1.5 md:gap-2 px-2.5 md:px-3 py-1 rounded bg-[#132027] border border-[#243842] text-xs text-[#b7ced7] hover:border-[#2dd4bf] hover:text-[#e6eff2] transition-colors whitespace-nowrap shrink-0"
          >
            <Search className="w-3.5 h-3.5 text-[#2dd4bf]" />
            <span className="hidden sm:inline">Buscar</span>
            <kbd className="font-mono-tabular text-[10px] text-[#7c9aa6] pl-1 hidden md:inline">Ctrl+K</kbd>
          </button>

          {/* In-App Install / Offline Pack Button */}
          {!native && <PWAInstallButton compact />}
          {native && (
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Minimizar janela" className="p-2 rounded hover:bg-[#253a43]" onClick={() => void nativeWindowAction('minimize')}><Minus className="size-4" /></button>
              <button type="button" aria-label="Fechar aplicativo" className="p-2 rounded hover:bg-[#64303a]" onClick={() => void nativeWindowAction('close')}><X className="size-4" /></button>
            </div>
          )}

          {/* Desktop/Tablet Overlay View Modes (Hidden on small smartphones) */}
          <div
            role="group"
            aria-label="Modos de visualização do overlay"
            className="hidden lg:flex items-center p-0.5 rounded bg-[#0a1115] border border-[#22353f]"
          >
            {VIEW_MODES.map((m) => {
              const active = overlay.viewMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setOverlay((o) => ({ ...o, viewMode: m.id }))}
                  className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#2dd4bf] text-[#081316]'
                      : 'text-[#8da9b5] hover:text-[#e6eff2]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Spoiler Level Quick Selector (Desktop) */}
          <div className="hidden xl:flex items-center gap-1.5 pl-1">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#7c9aa6]" aria-hidden="true" />
            <select
              aria-label="Nível de proteção contra spoilers"
              value={spoilers.level}
              onChange={(e) =>
                setSpoilers((s) => ({ ...s, level: Number(e.target.value) as SpoilerLevel }))
              }
              className="bg-[#132027] border border-[#243842] rounded px-2 py-1 text-xs text-[#e6eff2] focus:outline-none focus:border-[#2dd4bf]"
            >
              <option value={1}>Spoiler Nv.1 (Sutil)</option>
              <option value={2}>Spoiler Nv.2 (Direto)</option>
              <option value={3}>Spoiler Nv.3 (Total)</option>
            </select>
          </div>

          {gamepadName && (
            <span
              title={`Controle conectado: ${gamepadName}`}
              className="text-[#2dd4bf] p-1 hidden sm:inline"
              aria-label="Controle conectado"
            >
              <Gamepad2 className="w-4 h-4" />
            </span>
          )}
        </div>
      </header>

      {/* Main Content Stage switched by Overlay View Mode */}
      <div className="flex-1 min-h-0 flex overflow-hidden relative">
        {overlay.viewMode === 'compact' && (
          <CompactOverlayHud
            profile={activeProfile}
            overlay={overlay}
            onChangeViewMode={(mode) => setOverlay((o) => ({ ...o, viewMode: mode }))}
            onOpenQuickSearch={() => setQuickSearchOpen(true)}
            onNavigateExpanded={handleNavigate}
          />
        )}

        {overlay.viewMode === 'map' && (
          <main className="flex-1 min-w-0 h-full overflow-hidden">
            {renderActiveModule('map')}
          </main>
        )}

        {overlay.viewMode === 'minimap' && (
          <div
            data-testid="minimap-overlay-view"
            className={`flex-1 h-full relative flex items-end justify-end p-5 ${native ? '' : 'bg-[#070c0f]/75'}`}
          >
            <div className={`absolute top-4 left-4 text-xs text-[#7c9aa6] max-w-sm ${native ? 'hidden' : ''}`}>
              <p className="font-display text-sm text-[#e6eff2]">
                Minimapa Flutuante (Alt+M)
              </p>
              <p className="mt-1">
                Mantém a área principal livre sobre o emulador enquanto exibe marcadores próximos e a posição de Link no canto inferior direito.
              </p>
            </div>
            <div className="w-full max-w-[380px] h-[290px] sm:h-[310px] rounded-md overflow-hidden border-2 border-[#2dd4bf]/60 shadow-2xl bg-[#0b1114]">
              <HyruleMapView
                profile={activeProfile}
                spoilers={spoilers}
                overlay={overlay}
                focusedPoint={focusedPoint}
                minimapMode
                onUpdateProfile={updateActiveProfile}
                onRevealSpoiler={handleRevealSpoiler}
                onSaveCustomPreset={handleSaveCustomPreset}
              />
            </div>
          </div>
        )}

        {overlay.viewMode === 'second_monitor' && (
          <div
            data-testid="second-monitor-view"
            className="flex-1 min-w-0 h-full flex flex-col md:flex-row overflow-hidden"
          >
            {/* Left half: Always-live Interactive Map */}
            <div className="w-full md:w-1/2 h-1/2 md:h-full border-b md:border-b-0 md:border-r border-[#20323c] overflow-hidden">
              <HyruleMapView
                profile={activeProfile}
                spoilers={spoilers}
                overlay={overlay}
                focusedPoint={focusedPoint}
                defaultFilterOpen={false}
                onUpdateProfile={updateActiveProfile}
                onRevealSpoiler={handleRevealSpoiler}
                onSaveCustomPreset={handleSaveCustomPreset}
              />
            </div>

            {/* Right half: Module Switcher + Companion Encyclopedia */}
            <div className="w-full md:w-1/2 h-1/2 md:h-full flex flex-col overflow-hidden">
              <nav
                aria-label="Módulos do segundo monitor"
                className="px-3 py-2 bg-[#0e171c] border-b border-[#20323c] flex items-center gap-1 overflow-x-auto shrink-0"
              >
                {NAV_ITEMS.filter((i) => i.id !== 'map').map((item) => {
                  const Icon = item.icon;
                  const active = (activeModule === 'map' ? 'armor' : activeModule) === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveModule(item.id)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'bg-[#193038] text-[#2dd4bf]'
                          : 'text-[#8da9b5] hover:text-[#e6eff2] hover:bg-[#132027]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {item.label}
                    </button>
                  );
                })}
              </nav>
              <main className="flex-1 min-h-0 overflow-hidden">
                {renderActiveModule(activeModule === 'map' ? 'armor' : activeModule)}
              </main>
            </div>
          </div>
        )}

        {overlay.viewMode === 'expanded' && (
          <>
            {/* Desktop Left Navigation Rail (Hidden on Smartphones) */}
            <nav
              aria-label="Navegação principal do Purah Pad"
              className="hidden md:flex w-40 xl:w-48 shrink-0 h-full bg-[#0d161b] border-r border-[#20323c] flex-col justify-between overflow-y-auto py-2"
            >
              <div className="px-2 space-y-0.5">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`nav-${item.id}`}
                      aria-current={active ? 'page' : undefined}
                      onClick={() => setActiveModule(item.id)}
                      className={`w-full flex items-center gap-2.5 px-3 py-2 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#162a32] text-[#2dd4bf]'
                          : 'text-[#95b1bd] hover:bg-[#132027] hover:text-[#e6eff2]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="px-3.5 py-3 border-t border-[#1d2e37] text-[11px] text-[#7c9aa6] space-y-1">
                <div className="flex justify-between font-mono-tabular">
                  <span>Mapa Oficial</span>
                  <span className="text-[#f3d16c]">{metrics.officialMapPercent.toFixed(1)}%</span>
                </div>
                <div className="flex justify-between font-mono-tabular">
                  <span>Ampliado</span>
                  <span className="text-[#2dd4bf]">{metrics.extendedCompletionPercent.toFixed(1)}%</span>
                </div>
                <p className="text-[10px] text-[#5e7c88] pt-1">
                  Guia PT-BR v1.4.3 · 100% Offline
                </p>
              </div>
            </nav>

            {/* Primary Workspace Stage */}
            <main className="flex-1 min-w-0 h-full overflow-hidden">
              {renderActiveModule()}
            </main>
          </>
        )}
      </div>

      {/* Mobile Native-Style Bottom Tab Navigation Bar */}
      <nav
        aria-label="Navegação móvel do Purah Pad"
        data-testid="mobile-bottom-nav"
        className="md:hidden shrink-0 bg-[#0d161b] border-t border-[#20323c] grid grid-cols-5 pb-[env(safe-area-inset-bottom)] z-20"
      >
        {MOBILE_PRIMARY_TABS.map((tabId) => {
          const item = NAV_ITEMS.find((n) => n.id === tabId)!;
          const Icon = item.icon;
          const active = activeModule === tabId && !mobileMenuOpen;
          return (
            <button
              key={tabId}
              type="button"
              data-testid={`mobile-nav-${tabId}`}
              aria-current={active ? 'page' : undefined}
              onClick={() => handleNavigate(tabId)}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 min-h-[52px] text-[10px] font-medium transition-colors ${
                active ? 'text-[#2dd4bf]' : 'text-[#8da9b5]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-full px-1">{item.shortLabel}</span>
            </button>
          );
        })}

        <button
          type="button"
          data-testid="mobile-nav-more"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((v) => !v)}
          className={`flex flex-col items-center justify-center gap-0.5 py-2 min-h-[52px] text-[10px] font-medium transition-colors ${
            mobileMenuOpen || isSecondaryMobileActive ? 'text-[#2dd4bf]' : 'text-[#8da9b5]'
          }`}
        >
          <Menu className="w-4 h-4 shrink-0" />
          <span>Mais</span>
        </button>
      </nav>

      {/* Mobile "Mais Módulos & Opções" Bottom Sheet */}
      {mobileMenuOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mais módulos e configurações"
          data-testid="mobile-more-sheet"
          className="md:hidden fixed inset-0 z-40 bg-[#050a0c]/80 backdrop-blur-xs flex items-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-full rounded-t-xl bg-[#0e171c] border-t border-[#28404b] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] space-y-4 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-sm font-bold text-[#e6eff2]">
                  Módulos do Purah Pad
                </h2>
                <p className="text-[11px] font-mono-tabular text-[#8da9b5]">
                  {metrics.shrinesDone}/152 Santuários · {metrics.lightrootsDone}/120 Raízes · {metrics.officialMapPercent.toFixed(1)}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fechar menu móvel"
                className="p-2 rounded text-[#8da9b5] hover:text-[#e6eff2] hover:bg-[#192830]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.filter((i) => !MOBILE_PRIMARY_TABS.includes(i.id)).map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`flex items-center gap-2.5 p-3 rounded border text-left text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#162a32] border-[#2dd4bf]/60 text-[#2dd4bf]'
                        : 'bg-[#0b1216] border-[#20323c] text-[#d6e5ea]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0 text-[#2dd4bf]" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#1e2f38] flex items-center justify-between gap-3">
              <label htmlFor="mobile-spoiler-select" className="text-xs text-[#9bb5c0]">
                Proteção contra Spoilers
              </label>
              <select
                id="mobile-spoiler-select"
                value={spoilers.level}
                onChange={(e) =>
                  setSpoilers((s) => ({ ...s, level: Number(e.target.value) as SpoilerLevel }))
                }
                className="bg-[#132027] border border-[#243842] rounded px-2.5 py-1.5 text-xs text-[#e6eff2]"
              >
                <option value={1}>Nível 1 · Sutil</option>
                <option value={2}>Nível 2 · Direto</option>
                <option value={3}>Nível 3 · Total</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Mode 6: Instant Quick Search Command Palette */}
      <QuickSearchModal
        open={quickSearchOpen}
        spoilers={spoilers}
        onClose={() => setQuickSearchOpen(false)}
        onSelectResult={handleQuickSearchSelect}
        onJumpToMap={handleJumpToMap}
      />

      {/* Non-Intrusive Offline Status Notice */}
      <OfflineIndicator />
    </div>
  );
}
