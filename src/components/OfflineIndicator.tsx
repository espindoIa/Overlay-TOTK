import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-indicator"
      className="fixed bottom-16 md:bottom-4 left-3 z-40 flex items-center gap-2 rounded bg-[#2a2312]/95 border border-[#d4af37]/70 px-3 py-1.5 text-xs font-medium text-[#f3d16c] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Modo Offline ativo — usando mapa e enciclopédia em cache local</span>
    </div>
  );
};
