import { MapLayer } from '../types/totk';

export const TILE_WIDTH = 500;
export const TILE_HEIGHT = 400;
export const MAX_TILE_ZOOM = 2; // z=0 (1x1), z=1 (2x2), z=2 (4x4 = 2000x1600)

export interface TileCoord {
  layer: MapLayer;
  z: number;
  x: number;
  y: number;
}

export interface TileDrawRect {
  coord: TileCoord;
  key: string;
  url: string;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
}

/**
 * Selects optimal pyramid zoom level based on rendered map width in CSS pixels.
 * Keeps texel-to-pixel ratio near 1:1 while minimizing memory/VRAM footprint.
 */
export function selectTileZoomLevel(renderedMapWidthPx: number, dpr = 1): number {
  const effectiveWidth = renderedMapWidthPx * Math.min(dpr, 2);
  if (effectiveWidth <= 650) return 0;
  if (effectiveWidth <= 1450) return 1;
  return MAX_TILE_ZOOM;
}

export function tileKey(c: TileCoord): string {
  return `${c.layer}/${c.z}/${c.x}_${c.y}`;
}

export function tileUrl(c: TileCoord): string {
  return `/assets/tiles/${c.layer}/${c.z}/${c.x}_${c.y}.jpg`;
}

/**
 * Computes ONLY the tiles intersecting the visible viewport (frustum culling).
 */
export function computeVisibleTiles(params: {
  layer: MapLayer;
  originX: number;
  originY: number;
  mapW: number;
  mapH: number;
  viewportW: number;
  viewportH: number;
  dpr?: number;
}): { z: number; tiles: TileDrawRect[] } {
  const { layer, originX, originY, mapW, mapH, viewportW, viewportH, dpr = 1 } = params;
  const z = selectTileZoomLevel(mapW, dpr);
  const grid = 1 << z;
  const tileW = mapW / grid;
  const tileH = mapH / grid;

  const minTx = Math.max(0, Math.floor((0 - originX) / tileW));
  const maxTx = Math.min(grid - 1, Math.floor((viewportW - originX) / tileW));
  const minTy = Math.max(0, Math.floor((0 - originY) / tileH));
  const maxTy = Math.min(grid - 1, Math.floor((viewportH - originY) / tileH));

  const tiles: TileDrawRect[] = [];
  for (let ty = minTy; ty <= maxTy; ty++) {
    for (let tx = minTx; tx <= maxTx; tx++) {
      const coord: TileCoord = { layer, z, x: tx, y: ty };
      tiles.push({
        coord,
        key: tileKey(coord),
        url: tileUrl(coord),
        dx: originX + tx * tileW,
        dy: originY + ty * tileH,
        dw: tileW + 0.6, // Sub-pixel seam overlap prevents hairline gaps during smooth zoom
        dh: tileH + 0.6,
      });
    }
  }
  return { z, tiles };
}

/**
 * Bounded LRU cache for decoded map tiles to enforce low RAM/VRAM usage (<150MB compact target).
 */
export class TileLruCache<T> {
  private map = new Map<string, T>();
  private readonly capacity: number;

  constructor(capacity = 48) {
    this.capacity = Math.max(8, capacity);
  }

  get(key: string): T | undefined {
    const val = this.map.get(key);
    if (val === undefined) return undefined;
    // Refresh recency
    this.map.delete(key);
    this.map.set(key, val);
    return val;
  }

  set(key: string, value: T): void {
    if (this.map.has(key)) {
      this.map.delete(key);
    } else if (this.map.size >= this.capacity) {
      const oldestKey = this.map.keys().next().value;
      if (oldestKey !== undefined) {
        this.map.delete(oldestKey);
      }
    }
    this.map.set(key, value);
  }

  has(key: string): boolean {
    return this.map.has(key);
  }

  size(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
  }
}
