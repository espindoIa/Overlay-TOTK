import { MapPin } from 'lucide-react';
import type { Coordinates3D, MapLayer, MapPoi } from '../types/totk';
import { formatPoiCoords } from '../utils/totkEngine';

export type JumpToMap = (coords: Coordinates3D, layer: MapLayer, label: string, poiId?: string) => void;

const LAYER_LABELS = { surface: 'Superfície', sky: 'Céu', depths: 'Profundezas' };

export function EquipmentLocations({ sites, onJumpToMap }: { sites: MapPoi[]; onJumpToMap: JumpToMap }) {
  if (sites.length === 0) return null;
  return (
    <details className="rounded border border-[#29454e] bg-[#101e25]">
      <summary className="cursor-pointer px-3 py-2 text-sm font-medium text-[#8ee6d1]">
        {sites.length === 1 ? '1 local no atlas' : `${sites.length} locais no atlas`}
      </summary>
      <ul className="max-h-56 overflow-auto divide-y divide-[#243740]">
        {sites.map(site => (
          <li key={site.id}>
            <button type="button" onClick={() => onJumpToMap(site.coords, site.layer, site.namePt, site.id)}
              className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-[#1b333d]">
              <MapPin className="size-4 shrink-0 text-[#2dd4bf]" />
              <span className="min-w-0">
                <span className="block text-xs font-medium text-[#e6eff2]">
                  {site.acquisition === 'chest' ? 'Baú' : 'Ocorrência'} · {site.hintGuided}
                </span>
                <span className="block text-xs text-[#a1bac3]">
                  {LAYER_LABELS[site.layer]} · {formatPoiCoords(site)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
