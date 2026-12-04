import React, { useState } from 'react';
import { Check, Download, HardDriveDownload, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const {
    isInstallable,
    isInstalled,
    isIOS,
    offlinePackDone,
    downloadingPack,
    downloadProgress,
    install,
    downloadOfflinePack,
  } = usePWAInstall();

  const [showGuideModal, setShowGuideModal] = useState(false);

  // When already running as an installed standalone PWA, suppress header install CTA
  if (isInstalled && compact) {
    return null;
  }

  const handlePrimaryClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handlePrimaryClick}
        data-testid="pwa-install-button"
        aria-label={isInstalled ? 'Gerenciar modo offline' : 'Instalar aplicativo Purah Pad'}
        className={`flex items-center gap-1.5 rounded border transition-colors whitespace-nowrap shrink-0 ${
          compact
            ? 'px-2.5 py-1 bg-[#142a31] border-[#2dd4bf]/50 text-xs font-medium text-[#2dd4bf] hover:bg-[#1a3740]'
            : 'px-3 py-1.5 bg-[#142a31] border-[#2dd4bf]/50 text-xs font-medium text-[#2dd4bf] hover:bg-[#1a3740]'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className={compact ? 'hidden sm:inline' : ''}>
          {isInstalled ? 'Offline' : 'Instalar App'}
        </span>
      </button>

      {showGuideModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Instalar Purah Pad e Baixar Dados Offline"
          data-testid="pwa-install-modal"
          className="fixed inset-0 z-50 bg-[#050a0c]/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuideModal(false);
          }}
        >
          <div className="w-full max-w-md rounded-md bg-[#0e171c] border border-[#28404b] shadow-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#20323c] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#2dd4bf]" />
                <h2 className="text-sm font-semibold text-[#e6eff2]">
                  Instalar App & Uso 100% Offline
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Fechar janela de instalação"
                className="p-1 rounded text-[#8da9b5] hover:text-[#e6eff2] hover:bg-[#192830]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-4 text-xs text-[#b7ced7] leading-relaxed">
              {/* Step 1: Install as App */}
              {!isInstalled ? (
                <div className="space-y-2">
                  <p className="font-semibold text-[#e6eff2]">
                    1. Instalar na Tela Inicial (Android, iOS ou Windows)
                  </p>
                  {isInstallable ? (
                    <button
                      type="button"
                      onClick={async () => {
                        const ok = await install();
                        if (ok) setShowGuideModal(false);
                      }}
                      className="w-full py-2.5 rounded bg-[#2dd4bf] text-[#081316] font-semibold hover:bg-[#5eead4] transition-colors flex items-center justify-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Instalar Purah Pad Agora
                    </button>
                  ) : isIOS ? (
                    <ol className="list-decimal list-inside space-y-1 text-[#9bb5c0] bg-[#0a1115] p-3 rounded border border-[#1d2f38]">
                      <li>
                        Toque no botão <strong className="text-[#e6eff2]">Compartilhar</strong> na barra inferior do Safari.
                      </li>
                      <li>
                        Role para baixo e escolha <strong className="text-[#e6eff2]">Adicionar à Tela de Início</strong>.
                      </li>
                      <li>
                        Abra o ícone <strong className="text-[#2dd4bf]">Purah Pad</strong> direto da sua tela inicial sem barra do navegador.
                      </li>
                    </ol>
                  ) : (
                    <ol className="list-decimal list-inside space-y-1 text-[#9bb5c0] bg-[#0a1115] p-3 rounded border border-[#1d2f38]">
                      <li>
                        No <strong className="text-[#e6eff2]">Android (Chrome/Edge)</strong>: abra o menu <strong className="text-[#e6eff2]">⋮</strong> e toque em <strong className="text-[#2dd4bf]">Instalar aplicativo</strong> ou <strong className="text-[#2dd4bf]">Adicionar à tela inicial</strong>.
                      </li>
                      <li>
                        No <strong className="text-[#e6eff2]">iPhone/iPad (Safari)</strong>: toque em <strong className="text-[#e6eff2]">Compartilhar → Adicionar à Tela de Início</strong>.
                      </li>
                      <li>
                        No <strong className="text-[#e6eff2]">Windows 11 (Chrome/Edge)</strong>: clique no ícone de instalação na barra de endereço ou compile o overlay nativo em <code className="font-mono-tabular text-[#2dd4bf]">src-tauri/</code>.
                      </li>
                    </ol>
                  )}
                </div>
              ) : (
                <p className="text-[#2dd4bf] flex items-center gap-1.5 font-medium">
                  <Check className="w-4 h-4" />
                  Purah Pad já está instalado em modo aplicativo independente.
                </p>
              )}

              {/* Step 2: Pre-download All Map Tiles & Guide Assets Offline */}
              <div className="pt-3 border-t border-[#1e2f38] space-y-2.5">
                <div>
                  <p className="font-semibold text-[#e6eff2]">
                    2. Baixar Mapa Completo e Imagens para Uso Offline
                  </p>
                  <p className="text-[11px] text-[#8da9b5] mt-0.5">
                    Salva localmente no cache do dispositivo todos os 63 tiles de alta resolução das 3 camadas (Céu, Superfície e Profundezas) e as ilustrações do Compêndio (~5 MB).
                  </p>
                </div>

                {downloadingPack && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono-tabular text-[#2dd4bf]">
                      <span>Baixando pacote offline...</span>
                      <span>
                        {downloadProgress.done}/{downloadProgress.total}
                      </span>
                    </div>
                    <div className="w-full h-1.5 rounded bg-[#142229] overflow-hidden">
                      <div
                        className="h-full bg-[#2dd4bf] transition-all"
                        style={{
                          width: `${
                            downloadProgress.total > 0
                              ? Math.round((downloadProgress.done / downloadProgress.total) * 100)
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={downloadingPack}
                  onClick={downloadOfflinePack}
                  data-testid="download-offline-pack-btn"
                  className={`w-full py-2.5 rounded border font-medium flex items-center justify-center gap-2 transition-colors ${
                    offlinePackDone
                      ? 'bg-[#122620] border-[#2dd4bf]/50 text-[#2dd4bf]'
                      : 'bg-[#14242c] border-[#29434f] text-[#e6eff2] hover:border-[#2dd4bf]'
                  }`}
                >
                  {offlinePackDone ? (
                    <>
                      <Check className="w-4 h-4" />
                      Pacote Offline Salvo (Atualizar Cache)
                    </>
                  ) : (
                    <>
                      <HardDriveDownload className="w-4 h-4 text-[#2dd4bf]" />
                      {downloadingPack ? 'Baixando arquivos...' : 'Baixar Mapa & Guia Offline (~5 MB)'}
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
