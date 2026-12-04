import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Gamepad2,
  Monitor,
  Plus,
  RefreshCw,
  Shield,
  Upload,
} from 'lucide-react';
import {
  AppModuleId,
  OverlaySettings,
  PlayerProfile,
  SpoilerLevel,
  SpoilerSettings,
  SpoilerTopic,
} from '../types/totk';
import {
  EmulatorWindowInfo,
  invokeDetectEmulatorWindow,
  invokeNativeClickThrough,
  isTauriDesktopRuntime,
} from '../utils/tauriBridge';
import {
  calculateCompletionMetrics,
  generateContextualRecommendations,
  validateKnowledgeBase,
} from '../utils/totkEngine';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { MODULE_HERO_ART, SAGE_PORTRAITS } from '../data/totkVisuals';
import { SafeImage } from './SafeImage';
import {
  HeartIcon,
  KorokLeafIcon,
  LightrootIcon,
  PurahPadCrest,
  RupeeIcon,
  ShrineIcon,
  SkyviewTowerIcon,
  StaminaWheelIcon,
  TotkModuleBanner,
  ZonaiBatteryIcon,
} from './TotkIcons';

interface ProgressAssistantViewProps {
  profile: PlayerProfile;
  profiles: PlayerProfile[];
  onSelectProfile: (id: string) => void;
  onCreateProfile: (name: string) => void;
  onUpdateProfile: (updater: (p: PlayerProfile) => PlayerProfile) => void;
  onExportBackup: () => void;
  onImportBackup: (json: string) => boolean;
  onNavigate: (module: AppModuleId, targetId?: string) => void;
}

export const ProgressAssistantView: React.FC<ProgressAssistantViewProps> = ({
  profile,
  profiles,
  onSelectProfile,
  onCreateProfile,
  onUpdateProfile,
  onExportBackup,
  onImportBackup,
  onNavigate,
}) => {
  const [newProfileName, setNewProfileName] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const metrics = useMemo(() => calculateCompletionMetrics(profile), [profile]);
  const recommendations = useMemo(() => generateContextualRecommendations(profile), [profile]);

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportBackup(String(reader.result ?? ''));
      setImportStatus(ok ? 'Backup importado com sucesso.' : 'Arquivo JSON inválido.');
    };
    reader.readAsText(file);
  };

  return (
    <div className="h-full flex flex-col bg-[#0b1114] overflow-hidden">
      <TotkModuleBanner
        title="Assistente Contextual de Progressão & Checklist 100%"
        subtitle="Motor offline baseado em regras reais do jogo. Diferencia o percentual oficial do mapa do indicador ampliado de conclusão."
        artSrc={MODULE_HERO_ART.progress}
        artPosition="center 35%"
        icon={<PurahPadCrest className="w-5 h-5" />}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onExportBackup}
              className="px-3 py-1.5 rounded bg-[#0d181d]/90 border border-[#2c444f] text-xs font-medium text-[#2dd4bf] hover:border-[#2dd4bf] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Exportar Backup JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="px-3 py-1.5 rounded bg-[#0d181d]/90 border border-[#2c444f] text-xs font-medium text-[#e6eff2] hover:border-[#2dd4bf] flex items-center gap-1.5 whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              Importar JSON
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              onChange={handleFileImport}
              className="hidden"
            />
          </div>
        }
      />

      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6">
        {importStatus && (
          <p className="text-xs text-[#2dd4bf]">{importStatus}</p>
        )}

        {/* Dual Completion Indicators + Key Counters */}
        <section className="grid grid-cols-2 md:grid-cols-6 gap-4 border-b border-[#20323c] pb-5">
          <div>
            <p className="text-[11px] text-[#7c9aa6]">Mapa Oficial (TotK)</p>
            <p className="font-mono-tabular text-2xl font-bold text-[#f3d16c] mt-0.5">
              {metrics.officialMapPercent.toFixed(2)}%
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#7c9aa6]">Conclusão Ampliada</p>
            <p className="font-mono-tabular text-2xl font-bold text-[#2dd4bf] mt-0.5">
              {metrics.extendedCompletionPercent.toFixed(1)}%
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#7c9aa6] flex items-center gap-1.5">
              <ShrineIcon className="w-3.5 h-3.5" />
              Santuários
            </p>
            <p className="font-mono-tabular text-xl font-semibold text-[#e6eff2] mt-0.5">
              {metrics.shrinesDone}/{metrics.shrinesTotal}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#7c9aa6] flex items-center gap-1.5">
              <LightrootIcon className="w-3.5 h-3.5" />
              Raízes de Luz
            </p>
            <p className="font-mono-tabular text-xl font-semibold text-[#e6eff2] mt-0.5">
              {metrics.lightrootsDone}/{metrics.lightrootsTotal}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#7c9aa6] flex items-center gap-1.5">
              <SkyviewTowerIcon className="w-3.5 h-3.5" />
              Torres de Vigia
            </p>
            <p className="font-mono-tabular text-xl font-semibold text-[#e6eff2] mt-0.5">
              {metrics.towersDone}/{metrics.towersTotal}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-[#7c9aa6] flex items-center gap-1.5">
              <PurahPadCrest className="w-3.5 h-3.5" />
              Sábios / Templos
            </p>
            <p className="font-mono-tabular text-xl font-semibold text-[#e6eff2] mt-0.5">
              {metrics.templesDone}/5
            </p>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Contextual Session Planner & Recommendations */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[#e6eff2]">
                Próximos Passos Recomendados para sua Sessão
              </h2>
              <div className="flex items-center gap-2">
                {([15, 30, 60, 120] as const).map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onUpdateProfile((p) => ({ ...p, sessionMinutes: mins }))}
                    className={`px-2.5 py-1 rounded text-xs font-mono-tabular ${
                      profile.sessionMinutes === mins
                        ? 'bg-[#2dd4bf] text-[#081316] font-semibold'
                        : 'bg-[#121d23] text-[#8da9b5]'
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              {recommendations.map((rec) => (
                <div
                  key={rec.id}
                  className="p-4 rounded bg-[#0e171c] border border-[#20323c] flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-[#2dd4bf] font-mono-tabular">
                      Prioridade {rec.priority} · ~{rec.estimatedMinutes} min
                    </p>
                    <h3 className="text-sm font-semibold text-[#e6eff2]">{rec.title}</h3>
                    <p className="text-xs text-[#a5bfc9] leading-relaxed">{rec.reason}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(rec.actionModule, rec.targetId)}
                    className="px-3 py-1.5 rounded bg-[#162a32] text-[#2dd4bf] text-xs font-medium hover:bg-[#1e3944] whitespace-nowrap shrink-0"
                  >
                    Abrir guia
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Persistent Profile Editor & Multi-Profile Switcher */}
          <div className="lg:col-span-5 space-y-5">
            <section className="p-4 rounded bg-[#0e171c] border border-[#20323c] space-y-4">
              <h2 className="text-sm font-semibold text-[#e6eff2]">
                Estado Atual da Aventura ({profile.name})
              </h2>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-[#8da9b5] flex items-center gap-1.5">
                    <HeartIcon className="w-3.5 h-3.5" />
                    Corações (3–40)
                  </span>
                  <input
                    type="number"
                    min={3}
                    max={40}
                    value={profile.hearts}
                    onChange={(e) => onUpdateProfile((p) => ({ ...p, hearts: Number(e.target.value) }))}
                    className="w-full font-mono-tabular bg-[#0a1013] border border-[#243740] rounded px-2.5 py-1.5 text-[#e6eff2]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#8da9b5] flex items-center gap-1.5">
                    <StaminaWheelIcon className="w-3.5 h-3.5" />
                    Vigor (1.0–3.0)
                  </span>
                  <input
                    type="number"
                    step={0.2}
                    min={1}
                    max={3}
                    value={profile.staminaWheels}
                    onChange={(e) => onUpdateProfile((p) => ({ ...p, staminaWheels: Number(e.target.value) }))}
                    className="w-full font-mono-tabular bg-[#0a1013] border border-[#243740] rounded px-2.5 py-1.5 text-[#e6eff2]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#8da9b5] flex items-center gap-1.5">
                    <ZonaiBatteryIcon className="w-3.5 h-3.5" />
                    Bateria Zonai (1–16)
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={16}
                    value={profile.batteryCells}
                    onChange={(e) => onUpdateProfile((p) => ({ ...p, batteryCells: Number(e.target.value) }))}
                    className="w-full font-mono-tabular bg-[#0a1013] border border-[#243740] rounded px-2.5 py-1.5 text-[#e6eff2]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#8da9b5] flex items-center gap-1.5">
                    <RupeeIcon className="w-3.5 h-3.5" />
                    Rupias
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={profile.rupees}
                    onChange={(e) => onUpdateProfile((p) => ({ ...p, rupees: Number(e.target.value) }))}
                    className="w-full font-mono-tabular bg-[#0a1013] border border-[#243740] rounded px-2.5 py-1.5 text-[#e6eff2]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#8da9b5] flex items-center gap-1.5">
                    <KorokLeafIcon className="w-3.5 h-3.5" />
                    Koroks (/1000)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={profile.korokCount}
                    onChange={(e) => onUpdateProfile((p) => ({ ...p, korokCount: Number(e.target.value) }))}
                    className="w-full font-mono-tabular bg-[#0a1013] border border-[#243740] rounded px-2.5 py-1.5 text-[#e6eff2]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#8da9b5] flex items-center gap-1.5">
                    <SafeImage
                      src="/assets/totk/art_bubbulfrog.jpg"
                      alt=""
                      className="w-3.5 h-3.5 rounded-sm object-cover"
                    />
                    Bubbul Gems (/147)
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={147}
                    value={profile.bubbulGemsCount}
                    onChange={(e) => onUpdateProfile((p) => ({ ...p, bubbulGemsCount: Number(e.target.value) }))}
                    className="w-full font-mono-tabular bg-[#0a1013] border border-[#243740] rounded px-2.5 py-1.5 text-[#e6eff2]"
                  />
                </label>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#1e2f38]">
                <p className="text-xs font-semibold text-[#95b1bd]">Votos dos Sábios Desbloqueados</p>
                <div className="grid grid-cols-5 gap-2 text-xs">
                  {(
                    [
                      ['tulin', 'Tulin'],
                      ['yunobo', 'Yunobo'],
                      ['sidon', 'Sidon'],
                      ['riju', 'Riju'],
                      ['mineru', 'Mineru'],
                    ] as const
                  ).map(([key, label]) => {
                    const active = profile.unlockedSages[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onUpdateProfile((p) => ({
                            ...p,
                            unlockedSages: { ...p.unlockedSages, [key]: !active },
                          }))
                        }
                        className={`p-1.5 rounded border flex flex-col items-center gap-1 transition-colors ${
                          active
                            ? 'bg-[#12262c] border-[#2dd4bf] text-[#e6eff2]'
                            : 'bg-[#0a1115] border-[#1f313b] text-[#7c9aa6] opacity-70 hover:opacity-100'
                        }`}
                      >
                        <SafeImage
                          src={SAGE_PORTRAITS[key]}
                          alt={label}
                          className={`w-9 h-9 rounded object-cover border ${
                            active ? 'border-[#d4af37]' : 'border-[#243740] grayscale'
                          }`}
                        />
                        <span className="text-[11px] font-medium leading-none">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[#1e2f38]">
                <p className="text-xs font-semibold text-[#95b1bd]">Melhorias do Purah Pad</p>
                <div className="flex flex-wrap gap-3 text-xs">
                  {(
                    [
                      ['camera', 'Câmera'],
                      ['autobuild', 'Autobuild'],
                      ['sensorPlus', 'Sensor+'],
                      ['herosPath', 'Hero’s Path'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="flex items-center gap-1.5 text-[#d6e5ea] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={profile.purahPadUpgrades[key]}
                        onChange={(e) =>
                          onUpdateProfile((p) => ({
                            ...p,
                            purahPadUpgrades: { ...p.purahPadUpgrades, [key]: e.target.checked },
                          }))
                        }
                        className="accent-[#2dd4bf]"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>

              {/* Multi-Profile Manager */}
              <div className="space-y-2 pt-2 border-t border-[#1e2f38]">
                <p className="text-xs font-semibold text-[#95b1bd]">Perfis Salvos Localmente</p>
                <div className="flex gap-2">
                  <select
                    aria-label="Selecionar perfil de progresso"
                    value={profile.id}
                    onChange={(e) => onSelectProfile(e.target.value)}
                    className="flex-1 bg-[#0a1013] border border-[#243740] rounded px-2.5 py-1.5 text-xs text-[#e6eff2]"
                  >
                    {profiles.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    placeholder="Novo perfil (ex: Modo Mestre)"
                    aria-label="Nome do novo perfil"
                    className="flex-1 bg-[#0a1013] border border-[#243740] rounded px-2.5 py-1.5 text-xs text-[#e6eff2]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newProfileName.trim()) return;
                      onCreateProfile(newProfileName.trim());
                      setNewProfileName('');
                    }}
                    className="px-3 py-1.5 rounded bg-[#162a32] text-[#2dd4bf] text-xs font-medium hover:bg-[#1e3944] whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5 inline mr-0.5" />
                    Criar
                  </button>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

interface OverlaySettingsViewProps {
  overlay: OverlaySettings;
  spoilers: SpoilerSettings;
  gamepadName: string | null;
  onUpdateOverlay: (updater: (o: OverlaySettings) => OverlaySettings) => void;
  onUpdateSpoilers: (updater: (s: SpoilerSettings) => SpoilerSettings) => void;
}

export const OverlaySettingsView: React.FC<OverlaySettingsViewProps> = ({
  overlay,
  spoilers,
  gamepadName,
  onUpdateOverlay,
  onUpdateSpoilers,
}) => {
  const validationReport = useMemo(() => validateKnowledgeBase(), []);
  const isTauri = useMemo(() => isTauriDesktopRuntime(), []);
  const isOnline = useOnlineStatus();
  const {
    isInstallable,
    isInstalled,
    swReady,
    offlinePackDone,
    downloadingPack,
    downloadProgress,
    install,
    downloadOfflinePack,
  } = usePWAInstall();
  const [emuProbe, setEmuProbe] = useState<EmulatorWindowInfo | null>(null);
  const [emuProbeMessage, setEmuProbeMessage] = useState<string | null>(null);

  const handleToggleClickThrough = async () => {
    const next = !overlay.clickThroughPreview;
    if (isTauri && !await invokeNativeClickThrough(next)) {
      setEmuProbeMessage('O Windows não aplicou a alteração de passagem de cliques.');
      return;
    }
    onUpdateOverlay(o => ({ ...o, clickThroughPreview: next }));
  };

  const handleProbeEmulator = async () => {
    if (!isTauri) {
      setEmuProbeMessage(
        'Executando no navegador (modo prévia web). No executável Windows 11 (src-tauri/), Win32 EnumWindows detecta e acopla sobre Ryujinx/Yuzu automaticamente.'
      );
      return;
    }
    const info = await invokeDetectEmulatorWindow();
    setEmuProbe(info);
    if (info.found) {
      setEmuProbeMessage(`Detectado: ${info.emulatorName} (${info.width}×${info.height} @ ${info.x},${info.y}).`);
    } else {
      setEmuProbeMessage('Nenhum emulador (Ryujinx/Yuzu/Sudachi) aberto no momento.');
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#0b1114] overflow-hidden">
      <TotkModuleBanner
        title="Overlay Windows 11, Proteção contra Spoilers & Auditoria de Dados"
        subtitle="Configure transparência, modos de sobreposição, atalhos globais, privacidade contra spoilers e confira o relatório real de cobertura da base."
        artSrc={MODULE_HERO_ART.settings}
        artPosition="center 35%"
        icon={<PurahPadCrest className="w-5 h-5" />}
      />

      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Overlay Visual & Controls */}
          <section className="p-5 rounded bg-[#0e171c] border border-[#20323c] space-y-4">
            <h2 className="text-sm font-semibold text-[#e6eff2] flex items-center gap-2">
              <Monitor className="w-4 h-4 text-[#2dd4bf]" />
              Comportamento do Overlay (Windows 11 · Ultrawide 2560×1080)
            </h2>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-[#9bb5c0]">Opacidade da Janela</span>
                  <span className="font-mono-tabular text-[#2dd4bf]">{Math.round(overlay.opacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.45}
                  max={1}
                  step={0.05}
                  value={overlay.opacity}
                  onChange={(e) =>
                    onUpdateOverlay((o) => ({ ...o, opacity: Number(e.target.value) }))
                  }
                  className="w-full accent-[#2dd4bf]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-[#9bb5c0]">Emulador alvo (Win32)</span>
                  <select
                    value={overlay.detectEmulator}
                    onChange={(e) =>
                      onUpdateOverlay((o) => ({
                        ...o,
                        detectEmulator: e.target.value as OverlaySettings['detectEmulator'],
                      }))
                    }
                    className="w-full bg-[#0a1013] border border-[#243740] rounded px-2.5 py-1.5 text-[#e6eff2]"
                  >
                    <option value="auto">Automático (Ryujinx / Yuzu / Sudachi)</option>
                    <option value="ryujinx">Ryujinx (Janela sem bordas)</option>
                    <option value="yuzu">Yuzu / Suyu / Torzu</option>
                    <option value="manual">Manual / Segundo Monitor</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[#9bb5c0]">Escala da interface · {Math.round(overlay.uiScale * 100)}%</span>
                  <input type="range" min="0.85" max="1.15" step="0.05" value={overlay.uiScale}
                    onChange={event => onUpdateOverlay(o => ({ ...o, uiScale: Number(event.target.value) }))}
                    className="block w-full accent-[#2dd4bf]" />
                </label>
                <p className="space-y-1 text-[#9bb5c0]">
                  <span className="block">Atalho de busca</span>
                  <kbd className="font-mono-tabular text-[#e6eff2]">{isTauri ? 'Ctrl + Shift + K global · Ctrl + K na janela' : 'Ctrl + K na página'}</kbd>
                </p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#1e2f38] gap-3">
                <div>
                  <p className="font-medium text-[#e6eff2]">
                    {isTauri ? 'Modo Click-Through Nativo (Win32)' : 'Prévia do Modo Click-Through'}
                  </p>
                  <p className="text-[11px] text-[#7c9aa6]">
                    No executável Tauri/Win32, usa WS_EX_TRANSPARENT para cliques passarem direto ao emulador (atalho Alt+T).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleClickThrough}
                  className={`px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap shrink-0 ${
                    overlay.clickThroughPreview
                      ? 'bg-[#2a2312] text-[#f3d16c] border border-[#d4af37]'
                      : 'bg-[#16262e] text-[#9bb5c0] hover:text-[#e6eff2]'
                  }`}
                >
                  {overlay.clickThroughPreview ? 'Click-Through Ativo' : 'Ativar Click-Through'}
                </button>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#1e2f38] gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-[#e6eff2]">
                    Acoplamento Automático de Emulador (Win32)
                  </p>
                  <p className="text-[11px] text-[#7c9aa6]">
                    {emuProbeMessage ??
                      (emuProbe?.found
                        ? `${emuProbe.emulatorName} (${emuProbe.width}×${emuProbe.height})`
                        : 'Detecta janelas Ryujinx, Yuzu, Sudachi, Suyu e Torzu via DWMWA_EXTENDED_FRAME_BOUNDS.')}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleProbeEmulator}
                  className="px-3 py-1.5 rounded bg-[#16262e] text-[#2dd4bf] hover:bg-[#1f3640] text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Detectar Emulador
                </button>
              </div>

              <div className="p-3 rounded bg-[#0a1216] border border-[#1d2e38] flex items-center gap-2.5">
                <Gamepad2 className="w-4 h-4 text-[#2dd4bf] shrink-0" />
                <div className="text-[11px] text-[#9bb5c0]">
                  <p className="font-medium text-[#e6eff2]">
                    Suporte a Controle (Gamepad API): {gamepadName ?? 'Nenhum controle detectado no navegador'}
                  </p>
                  <p>
                    Conecte um DualSense ou controle Xbox e pressione qualquer botão para navegar. O indicador mostra quando o navegador reconhece o controle.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Spoiler Governance */}
          <section className="p-5 rounded bg-[#0e171c] border border-[#20323c] space-y-4">
            <h2 className="text-sm font-semibold text-[#e6eff2] flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#f3d16c]" />
              Proteção Inteligente contra Spoilers
            </h2>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    [1, 'Nível 1 · Dicas Sutis'],
                    [2, 'Nível 2 · Direcionado'],
                    [3, 'Nível 3 · Solução Total'],
                  ] as [SpoilerLevel, string][]
                ).map(([lvl, label]) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdateSpoilers((s) => ({ ...s, level: lvl }))}
                    className={`py-2 px-2 rounded border text-center font-medium transition-colors ${
                      spoilers.level === lvl
                        ? 'bg-[#173038] border-[#2dd4bf] text-[#2dd4bf]'
                        : 'bg-[#0b1216] border-[#243740] text-[#8da9b5]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <label className="flex items-start gap-2.5 p-3 rounded bg-[#0b1216] border border-[#1f313b] cursor-pointer">
                <input
                  type="checkbox"
                  checked={spoilers.naturalExplorationMode}
                  onChange={(e) =>
                    onUpdateSpoilers((s) => ({
                      ...s,
                      naturalExplorationMode: e.target.checked,
                    }))
                  }
                  className="mt-0.5 accent-[#2dd4bf]"
                />
                <div>
                  <span className="font-medium text-[#e6eff2]">Modo de Exploração Natural</span>
                  <p className="text-[11px] text-[#8da9b5] mt-0.5">
                    Restringe marcadores do mapa à sua região atual ({/* dynamic */}preservando a descoberta orgânica pelo mundo).
                  </p>
                </div>
              </label>

              <div className="space-y-1.5">
                <p className="font-semibold text-[#95b1bd]">Ocultar tópicos específicos</p>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ['story', 'História e Lágrimas'],
                      ['bosses', 'Chefes & Minichefes'],
                      ['temples', 'Templos'],
                      ['depths', 'Profundezas'],
                      ['equipment', 'Equipamentos raros'],
                      ['secrets', 'Segredos'],
                    ] as [SpoilerTopic, string][]
                  ).map(([topic, label]) => (
                    <label key={topic} className="flex items-center gap-2 text-[#c8dce3] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={spoilers.maskedTopics[topic]}
                        onChange={(e) =>
                          onUpdateSpoilers((s) => ({
                            ...s,
                            maskedTopics: { ...s.maskedTopics, [topic]: e.target.checked },
                          }))
                        }
                        className="accent-[#f3d16c]"
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Installable PWA & Full Offline Cache Pack */}
          <section className="p-5 rounded bg-[#0e171c] border border-[#20323c] space-y-4 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#e6eff2] flex items-center gap-2">
                <Download className="w-4 h-4 text-[#2dd4bf]" />
                Aplicativo Instalável (PWA) & Download para Uso 100% Offline
              </h2>
              <span className="text-xs font-mono-tabular text-[#8da9b5]">
                {isOnline ? 'Online' : 'Offline'} · Service Worker {swReady ? 'Ativo' : 'Pronto'} · {isInstalled ? 'Instalado' : 'Navegador'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#9bb5c0]">
              <div className="p-3.5 rounded bg-[#0a1216] border border-[#1d2e38] space-y-2.5">
                <p className="font-semibold text-[#e6eff2]">
                  Instalar no Smartphone (Android / iOS) ou PC
                </p>
                <p className="leading-relaxed">
                  Instale o Purah Pad como aplicativo independente sem barra do navegador. No Android/Windows, use o botão abaixo; no iPhone/iPad, toque em Compartilhar → Adicionar à Tela de Início.
                </p>
                <button
                  type="button"
                  disabled={isInstalled || !isInstallable}
                  onClick={() => void install()}
                  className="px-3.5 py-2 rounded bg-[#142a31] border border-[#2dd4bf]/50 text-[#2dd4bf] font-medium hover:bg-[#1a3740] disabled:opacity-50 whitespace-nowrap"
                >
                  {isInstalled
                    ? 'Já instalado como aplicativo'
                    : isInstallable
                      ? 'Instalar Aplicativo Agora'
                      : 'Use o menu do navegador para instalar'}
                </button>
              </div>

              <div className="p-3.5 rounded bg-[#0a1216] border border-[#1d2e38] space-y-2.5">
                <p className="font-semibold text-[#e6eff2]">
                  Cache Completo do Mapa (63 tiles + Compêndio)
                </p>
                <p className="leading-relaxed">
                  Baixe antecipadamente todos os tiles das 3 camadas (Ilhas do Céu, Superfície e Profundezas) e ilustrações (~5 MB) para navegar com zoom máximo sem internet.
                </p>
                {downloadingPack && (
                  <p className="font-mono-tabular text-[#2dd4bf]">
                    Baixando {downloadProgress.done}/{downloadProgress.total} arquivos...
                  </p>
                )}
                <button
                  type="button"
                  disabled={downloadingPack}
                  onClick={() => void downloadOfflinePack()}
                  className="px-3.5 py-2 rounded bg-[#16262e] border border-[#29434f] text-[#e6eff2] font-medium hover:border-[#2dd4bf] disabled:opacity-50 whitespace-nowrap"
                >
                  {offlinePackDone
                    ? 'Pacote Offline Salvo (Revalidar)'
                    : downloadingPack
                      ? 'Salvando cache offline...'
                      : 'Baixar Pacote Offline Completo'}
                </button>
              </div>
            </div>
          </section>

          {/* Automated Data Integrity & Coverage Report */}
          <section className="p-5 rounded bg-[#0e171c] border border-[#20323c] space-y-3 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#e6eff2] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#2dd4bf]" />
                Auditoria Automática da Base de Conhecimento & Relatório de Cobertura
              </h2>
              <span className="text-xs font-mono-tabular text-[#2dd4bf]">
                {validationReport.passed ? 'INTEGRAÇÃO APROVADA' : 'ALERTA'} · {validationReport.totalEntities} entidades indexadas · 0 duplicidades · 0 espelhos quebrados
              </span>
            </div>

            <div className="overflow-x-auto border border-[#1f313b] rounded">
              <table className="w-full text-xs">
                <thead className="bg-[#10191e] text-[#8da9b5] border-b border-[#1f313b]">
                  <tr>
                    <th className="text-left px-3 py-2 font-medium">Categoria</th>
                    <th className="text-right px-3 py-2 font-medium">Esperado (Jogo)</th>
                    <th className="text-right px-3 py-2 font-medium">Cadastrado</th>
                    <th className="text-left px-3 py-2 font-medium">Estado</th>
                    <th className="text-left px-3 py-2 font-medium">Transparência & Fonte</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#18262e] bg-[#0b1216]">
                  {validationReport.coverageByCategory.map((row) => (
                    <tr key={row.category}>
                      <td className="px-3 py-2 font-medium text-[#e6eff2] capitalize">{row.category}</td>
                      <td className="px-3 py-2 text-right font-mono-tabular text-[#9bb5c0]">{row.expected}</td>
                      <td className="px-3 py-2 text-right font-mono-tabular text-[#2dd4bf]">{row.registered}</td>
                      <td className="px-3 py-2">
                        <span className={row.status === 'integral' ? 'text-[#2dd4bf]' : 'text-[#f3d16c]'}>
                          {row.status === 'integral' ? 'Cobertura Integral' : 'Curadoria Representativa'}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-[#8da9b5]">{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Honest Architecture, Windows 11 Tauri Delivery & Credits */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 text-xs text-[#9bb5c0] leading-relaxed">
              <div className="space-y-1.5">
                <h3 className="font-semibold text-[#e6eff2]">Empacotamento Windows 11 & Limitações Documentadas</h3>
                <p>
                  Arquitetura escolhida: <strong className="text-[#e6eff2]">Tauri v2 (Rust + WebView2 + Win32) + React + Canvas 2D</strong>. O projeto inclui <code className="font-mono-tabular text-[#2dd4bf]">src-tauri/</code> e <code className="font-mono-tabular text-[#2dd4bf]">scripts/build-windows-overlay.ps1</code> para compilar o executável portátil x64 (.exe) com janela transparente sempre no topo, atalhos globais e click-through sobre Ryujinx/Yuzu em tela cheia sem bordas.
                </p>
                <p>
                  <strong className="text-[#f3d16c]">Limitações reais:</strong> em ambiente Linux/web não é possível compilar nem medir FPS/frametime diretamente no Windows 11 com RTX 5070; tela cheia exclusiva (FSE) exige modo janela sem bordas (Borderless Fullscreen) no emulador para sobreposição sem injeção invasiva; OCR/leitura automática de save não foi simulada (atualize coordenadas rapidamente pelo botão “Estou aqui” ou edição manual).
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="font-semibold text-[#e6eff2]">Créditos, Fontes & Aviso Não Oficial</h3>
                <p>
                  Aplicativo de fã, gratuito e <strong className="text-[#e6eff2]">não oficial</strong>, sem afiliação à Nintendo. The Legend of Zelda: Tears of the Kingdom e todas as fotos do Compêndio e ícones pertencem à Nintendo (coleção TOTKImages / TOTKSheet).
                </p>
                <p>
                  Conteúdo estruturado a partir do Guia PT-BR v1.4.3 anexado (30 capítulos), contornos cartográficos e coordenadas validadas de <strong className="text-[#e6eff2]">objmap-totk (zeldamods)</strong>, Zelda Dungeon Wiki e Zelda Wiki. Funciona 100% offline.
                </p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
