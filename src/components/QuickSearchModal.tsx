import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, EyeOff, MapPin, Search, X } from 'lucide-react';
import { AppModuleId, Coordinates3D, MapLayer, SpoilerSettings } from '../types/totk';
import { formatCoords, searchKnowledgeBase, UniversalSearchResult } from '../utils/totkEngine';

interface QuickSearchModalProps {
  open: boolean;
  spoilers: SpoilerSettings;
  onClose: () => void;
  onSelectResult: (result: UniversalSearchResult) => void;
  onJumpToMap: (coords: Coordinates3D, layer: MapLayer, label: string, poiId?: string) => void;
}

const QUICK_SUGGESTIONS = [
  'armadura de frio',
  'receita ataque nivel 3',
  'onde pegar armas intactas',
  'hoverbike',
  'lynel prateado',
  'diamante',
  'sundelion',
  'Lookout Landing',
];

const MODULE_LABELS: Record<AppModuleId, string> = {
  map: 'Mapa',
  armor: 'Armaduras',
  weapons: 'Armas & Fusão',
  cooking: 'Culinária',
  combat: 'Combate',
  guides: 'Missões',
  zonai: 'Zonai',
  farming: 'Farming',
  progress: 'Progresso',
  settings: 'Overlay',
};

export const QuickSearchModal: React.FC<QuickSearchModalProps> = ({
  open,
  spoilers,
  onClose,
  onSelectResult,
  onJumpToMap,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return searchKnowledgeBase(query, spoilers).slice(0, 18);
  }, [query, spoilers]);

  useEffect(() => {
    if (open) {
      const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setActiveIndex(0);
      const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => { window.clearTimeout(timer); if (previous?.isConnected) previous.focus(); };
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (open) document.getElementById(`quick-result-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Tab') {
      const targets = e.currentTarget.querySelectorAll<HTMLElement>('input, button:not([disabled])');
      const first = targets[0], last = targets[targets.length - 1];
      if (e.shiftKey && document.activeElement === first && last) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last && first) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'Enter' && e.target !== inputRef.current) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((idx) => (results.length > 0 ? (idx + 1) % results.length : 0));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((idx) => (results.length > 0 ? (idx - 1 + results.length) % results.length : 0));
      return;
    }
    if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      onSelectResult(results[activeIndex]);
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Consulta Rápida Purah Pad"
      data-testid="quick-search-modal"
      className="fixed inset-0 z-50 bg-[#050a0c]/80 backdrop-blur-xs flex items-start justify-center pt-[10vh] px-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-2xl bg-[#0e171c] border border-[#2a424d] rounded-md shadow-2xl overflow-hidden flex flex-col max-h-[76vh]"
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#20323c]">
          <Search className="w-4 h-4 text-[#2dd4bf] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Consulta Rápida (PT-BR ou Inglês): ex. armadura de frio, receita ataque, hoverbike, santuário..."
            aria-label="Pesquisar na enciclopédia e mapa de Hyrule"
            data-testid="quick-search-input"
            className="flex-1 bg-transparent text-sm text-[#e6eff2] placeholder-[#6c8a96] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar Consulta Rápida"
            className="p-1 rounded text-[#7c9aa6] hover:text-[#e6eff2] hover:bg-[#192830]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1">
          {!query.trim() ? (
            <div className="p-5 space-y-3">
              <p className="text-xs font-medium text-[#8da9b5]">
                Consultas rápidas frequentes durante a gameplay
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setQuery(s)}
                    className="px-3 py-1.5 rounded bg-[#132128] border border-[#243740] text-xs text-[#cde0e7] hover:border-[#2dd4bf] hover:text-[#2dd4bf] transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[#6c8a96] pt-2">
                Use as setas para navegar, Enter para abrir e Esc para retornar imediatamente ao jogo.
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#7c9aa6]">
              Nenhum resultado encontrado para “{query}”. Tente termos como “frio”, “ataque”, “fogo”, “intactas”, “lynel” ou o nome de um santuário.
            </div>
          ) : (
            <ul className="divide-y divide-[#18262e]" role="listbox">
              {results.map((res, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <li
                    key={res.id}
                    id={`quick-result-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    className={`flex items-center justify-between gap-3 px-4 py-2.5 transition-colors ${
                      isSelected ? 'bg-[#162730]' : 'hover:bg-[#121e25]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectResult(res);
                        onClose();
                      }}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-[#2dd4bf] shrink-0">
                          {MODULE_LABELS[res.module]}
                        </span>
                        <span className="text-[#4a6672]" aria-hidden="true">·</span>
                        <span className="text-sm font-semibold text-[#e6eff2] truncate">
                          {res.spoilerMasked ? 'Conteúdo protegido contra spoilers' : res.titlePt}
                        </span>
                        {res.spoilerMasked && <EyeOff className="w-3.5 h-3.5 text-[#f3d16c] shrink-0" />}
                      </div>
                      <p className="text-xs text-[#8da9b5] truncate mt-0.5">
                        {res.spoilerMasked
                          ? 'Clique para abrir o módulo e revelar manualmente se desejar.'
                          : res.subtitle}
                        {res.coords && !res.spoilerMasked ? ` · ${formatCoords(res.coords, res.altitudeKnown)}` : ''}
                      </p>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {res.coords && res.layer && !res.spoilerMasked && (
                        <button
                          type="button"
                          onClick={() => {
                            onJumpToMap(res.coords!, res.layer!, res.titlePt, res.module === 'map' ? res.targetId : undefined);
                            onClose();
                          }}
                          className="px-2 py-1 rounded bg-[#13242c] border border-[#243a45] text-[11px] text-[#2dd4bf] hover:border-[#2dd4bf] flex items-center gap-1 whitespace-nowrap"
                        >
                          <MapPin className="w-3 h-3" />
                          Mapa
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onSelectResult(res);
                          onClose();
                        }}
                        aria-label={res.spoilerMasked ? 'Abrir conteúdo protegido' : `Abrir ${res.titlePt}`}
                        className="p-1.5 rounded text-[#8da9b5] hover:text-[#e6eff2]"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
