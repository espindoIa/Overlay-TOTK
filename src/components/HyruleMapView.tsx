import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Crosshair,
  Eye,
  EyeOff,
  Filter,
  Layers,
  Minus,
  Navigation,
  Plus,
  Route,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { ALL_MAP_POIS, MAP_POI_BY_ID, MAP_REGIONS } from '../data/worldPois';
import {
  Coordinates3D,
  MapLayer,
  MapPoi,
  OverlaySettings,
  PlayerProfile,
  PoiCategory,
  SpoilerSettings,
} from '../types/totk';
import {
  distance2D,
  formatCoords,
  hyruleToNormalized,
  normalizeText,
  formatPoiCoords,
  isLocationMasked,
  matchesLocationQuery,
  normalizedToHyrule,
} from '../utils/totkEngine';
import {
  TileLruCache,
  computeVisibleTiles,
  tileKey,
  tileUrl,
} from '../utils/tiledMapEngine';
import { SafeImage } from './SafeImage';

interface HyruleMapViewProps {
  profile: PlayerProfile;
  spoilers: SpoilerSettings;
  overlay: OverlaySettings;
  focusedPoint: MapPoi | null;
  minimapMode?: boolean;
  defaultFilterOpen?: boolean;
  onUpdateProfile: (updater: (p: PlayerProfile) => PlayerProfile) => void;
  onRevealSpoiler: (id: string) => void;
  onSaveCustomPreset: (name: string, categories: PoiCategory[], hideCompleted: boolean) => void;
  onSelectPoiExternal?: (poiId: string | null) => void;
}

const LAYER_CONFIG: Record<MapLayer, { label: string; imgSrc: string; bg: string; accent: string }> = {
  sky: {
    label: 'Ilhas do Céu',
    imgSrc: '/assets/guide/map_sky_grid.jpg',
    bg: '#101b22',
    accent: '#38bdf8',
  },
  surface: {
    label: 'Superfície',
    imgSrc: '/assets/guide/map_surface_grid.jpg',
    bg: '#111a18',
    accent: '#2dd4bf',
  },
  depths: {
    label: 'Profundezas',
    imgSrc: '/assets/guide/map_depths_grid.jpg',
    bg: '#090d10',
    accent: '#a78bfa',
  },
};

export const CATEGORY_META: Record<PoiCategory, { label: string; color: string; short: string }> = {
  shrine: { label: 'Santuários (152)', color: '#2dd4bf', short: 'S' },
  lightroot: { label: 'Raízes de Luz (120)', color: '#34d399', short: 'L' },
  tower: { label: 'Torres de Vigia (15)', color: '#38bdf8', short: 'T' },
  temple: { label: 'Templos (5)', color: '#f59e0b', short: '★' },
  fairy: { label: 'Grandes Fadas (4)', color: '#f472b6', short: 'F' },
  geoglyph: { label: 'Geoglifos / Lágrimas', color: '#e2e8f0', short: 'G' },
  settlement: { label: 'Vilas e Cidades', color: '#fbbf24', short: 'V' },
  bargainer: { label: 'Estátuas Negociantes', color: '#c084fc', short: 'P' },
  chasm: { label: 'Abismos', color: '#ef4444', short: 'A' },
  boss: { label: 'Chefes & Minichefes', color: '#fb7185', short: 'B' },
  armor: { label: 'Armaduras & Roupas', color: '#60a5fa', short: 'R' },
  chest: { label: 'Baús gerais', color: '#facc82', short: '▣' },
  weapon: { label: 'Armas, Arcos e Escudos', color: '#f97316', short: 'W' },
  dispenser: { label: 'Dispensadores Zonai', color: '#a3e635', short: 'Z' },
  resource: { label: 'Recursos & Culinária', color: '#4ade80', short: 'C' },
  collectible: { label: 'Coletáveis & Serviços', color: '#facc15', short: 'K' },
  secret: { label: 'Segredos & Poderes', color: '#d4af37', short: '!' },
  stable: { label: 'Estábulos', color: '#d97706', short: 'E' },
};

const ALL_CATEGORIES = Object.keys(CATEGORY_META) as PoiCategory[];

const DEFAULT_CATEGORIES: PoiCategory[] = ['tower', 'shrine', 'lightroot', 'settlement', 'stable', 'fairy'];

const MAP_PRESETS: { id: string; label: string; categories: PoiCategory[]; layer?: MapLayer; maxSpoiler?: 1 | 2 | 3 }[] = [
  { id: 'preset-default', label: 'Viagem e exploração', categories: DEFAULT_CATEGORIES },
  { id: 'preset-chests', label: 'Baús do tesouro', categories: ['chest', 'armor', 'weapon'] },
  { id: 'preset-initial', label: 'Exploração inicial sem spoilers', categories: ['tower', 'shrine', 'settlement', 'fairy', 'chasm'], layer: 'surface', maxSpoiler: 1 },
  { id: 'preset-gear', label: 'Melhores armas e armaduras', categories: ['armor', 'weapon', 'settlement', 'fairy'] },
  { id: 'preset-hearts', label: 'Corações, vigor e bateria', categories: ['shrine', 'lightroot', 'dispenser', 'secret'] },
  { id: 'preset-farm', label: 'Farmar rupias, Zonaite e comida', categories: ['boss', 'resource', 'dispenser', 'weapon'] },
  { id: 'preset-depths', label: 'Explorar as Profundezas', categories: ['lightroot', 'bargainer', 'boss', 'secret', 'weapon'], layer: 'depths' },
  { id: 'preset-temples', label: 'Preparação para Templos', categories: ['temple', 'tower', 'settlement', 'fairy'] },
  { id: 'preset-all', label: 'Todas as categorias', categories: ALL_CATEGORIES },
];

interface RenderedHitTarget {
  poi?: MapPoi;
  clusterPois?: MapPoi[];
  sx: number;
  sy: number;
  r: number;
}

export const HyruleMapView: React.FC<HyruleMapViewProps> = ({
  profile,
  spoilers,
  overlay,
  focusedPoint,
  minimapMode = false,
  defaultFilterOpen,
  onUpdateProfile,
  onRevealSpoiler,
  onSaveCustomPreset,
  onSelectPoiExternal,
}) => {
  const [activeLayer, setActiveLayer] = useState<MapLayer>(profile.currentLayer || 'surface');
  const [mirrorOverlay, setMirrorOverlay] = useState<boolean>(true);
  const [filterOpen, setFilterOpen] = useState<boolean>(() => {
    if (defaultFilterOpen !== undefined) return defaultFilterOpen;
    if (minimapMode) return false;
    if (typeof window !== 'undefined' && window.innerWidth < 1024) return false;
    return true;
  });
  const [routePanelOpen, setRoutePanelOpen] = useState<boolean>(false);
  const [selectedCategories, setSelectedCategories] = useState<PoiCategory[]>(DEFAULT_CATEGORIES);
  const [chestsOnly, setChestsOnly] = useState(false);
  const [resultLimit, setResultLimit] = useState(10);
  const [selectedRegion, setSelectedRegion] = useState<string>('ALL');
  const [hideCompleted, setHideCompleted] = useState<boolean>(false);
  const [filterSearch, setFilterSearch] = useState<string>('');
  const [activePresetId, setActivePresetId] = useState<string>('preset-default');
  const [customPresetName, setCustomPresetName] = useState<string>('');

  const [selectedPoiId, setSelectedPoiId] = useState<string | null>(focusedPoint?.id ?? null);
  const [copiedCoords, setCopiedCoords] = useState<boolean>(false);
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoveredPoiName, setHoveredPoiName] = useState<string | null>(null);

  // Camera state: center in normalized [0..1] map space, zoom >= 0.85
  const [camera, setCamera] = useState<{ cx: number; cy: number; zoom: number }>({
    cx: 0.48,
    cy: 0.48,
    zoom: minimapMode ? 2.2 : 1.15,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const tileCacheRef = useRef<TileLruCache<HTMLImageElement>>(new TileLruCache<HTMLImageElement>(48));
  const pendingTilesRef = useRef<Set<string>>(new Set());
  const hitTargetsRef = useRef<RenderedHitTarget[]>([]);
  const dragRef = useRef<{ dragging: boolean; moved: boolean; startX: number; startY: number; startCx: number; startCy: number }>({
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    startCx: 0.5,
    startCy: 0.5,
  });
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const [tilesLoadedTick, setTilesLoadedTick] = useState(0);

  // Helper to request a tile into the bounded LRU cache asynchronously
  const requestTile = (key: string, url: string) => {
    if (tileCacheRef.current.has(key) || pendingTilesRef.current.has(key)) return;
    pendingTilesRef.current.add(key);
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      pendingTilesRef.current.delete(key);
      tileCacheRef.current.set(key, img);
      setTilesLoadedTick((t) => t + 1);
    };
    img.onerror = () => {
      pendingTilesRef.current.delete(key);
    };
    img.src = url;
  };

  // Preload lightweight z=0 base tiles for all 3 layers as instant fallback underlayers
  useEffect(() => {
    (['surface', 'sky', 'depths'] as MapLayer[]).forEach((layer) => {
      const coord = { layer, z: 0, x: 0, y: 0 };
      requestTile(tileKey(coord), tileUrl(coord));
    });
  }, []);

  const centerPoi = (poi: MapPoi) => {
    setActiveLayer(poi.layer);
    setSelectedPoiId(poi.id);
    const { nx, ny } = hyruleToNormalized(poi.coords.x, poi.coords.y);
    setCamera(c => ({ cx: nx, cy: ny, zoom: Math.max(c.zoom, 3.2) }));
    if (window.innerWidth < 1024) setFilterOpen(false);
  };

  useEffect(() => {
    if (!focusedPoint) return;
    setSelectedCategories(previous => previous.includes(focusedPoint.category)
      ? previous : [...previous, focusedPoint.category]);
    setSelectedRegion('ALL');
    setFilterSearch('');
    setChestsOnly(false);
    setActivePresetId('');
    centerPoi(focusedPoint);
  }, [focusedPoint]);

  const completedSet = useMemo(() => new Set(profile.completedPoiIds), [profile.completedPoiIds]);
  const selectedPoi = selectedPoiId === focusedPoint?.id
    ? focusedPoint : MAP_POI_BY_ID.get(selectedPoiId ?? '') ?? null;
  const isPoiMasked = (poi: MapPoi) => isLocationMasked(poi.spoilerLevel, poi.spoilerTopic, poi.id, spoilers);

  const filteredPois = useMemo(() => {
    const q = normalizeText(filterSearch);
    return ALL_MAP_POIS.filter(poi => {
      if (poi.layer !== activeLayer || !selectedCategories.includes(poi.category)) return false;
      if (chestsOnly && poi.acquisition !== 'chest') return false;
      if (selectedRegion !== 'ALL' && poi.region !== selectedRegion) return false;
      if (hideCompleted && (completedSet.has(poi.id) || profile.shrineStatuses[poi.id]?.completed)) return false;
      if (spoilers.naturalExplorationMode && poi.region !== profile.currentRegion && poi.category !== 'tower') return false;
      if (!q) return true;
      if (isLocationMasked(poi.spoilerLevel, poi.spoilerTopic, poi.id, spoilers)) return false;
      return matchesLocationQuery(poi, q);
    });
  }, [activeLayer, selectedCategories, selectedRegion, chestsOnly, hideCompleted, completedSet, profile.shrineStatuses, profile.currentRegion, spoilers, filterSearch]);

  // Explicit selections remain visible while browsing search results or crossing layers.
  const displayPois = useMemo(() => selectedPoi?.layer === activeLayer && !filteredPois.some(poi => poi.id === selectedPoi.id)
    ? [...filteredPois, selectedPoi] : filteredPois, [selectedPoi, activeLayer, filteredPois]);

  // Mirror points (Surface Shrines shown faintly on Depths, or Depths Lightroots shown faintly on Surface)
  const mirrorPois = useMemo(() => {
    if (!mirrorOverlay || activeLayer === 'sky') return [];
    const targetCategory: PoiCategory = activeLayer === 'surface' ? 'lightroot' : 'shrine';
    return ALL_MAP_POIS.filter((p) => p.category === targetCategory && p.mirrorId);
  }, [mirrorOverlay, activeLayer]);

  const selectedMirrorPoi = useMemo(
    () => (selectedPoi?.mirrorId ? ALL_MAP_POIS.find((p) => p.id === selectedPoi.mirrorId) ?? null : null),
    [selectedPoi]
  );

  // Category counts for the current layer
  const layerCategoryCounts = useMemo(() => {
    const counts: Record<string, { total: number; done: number }> = {};
    for (const poi of ALL_MAP_POIS) {
      if (poi.layer !== activeLayer) continue;
      if (!counts[poi.category]) counts[poi.category] = { total: 0, done: 0 };
      counts[poi.category].total += 1;
      if (completedSet.has(poi.id) || profile.shrineStatuses[poi.id]?.completed) {
        counts[poi.category].done += 1;
      }
    }
    return counts;
  }, [activeLayer, completedSet, profile.shrineStatuses]);

  // Helper to convert normalized map coords -> screen canvas px
  const getMapMetrics = (width: number, height: number, cam = camera) => {
    const baseScale = Math.min(width / 1.25, height) * cam.zoom;
    const mapW = baseScale * 1.25;
    const mapH = baseScale;
    const originX = width / 2 - cam.cx * mapW;
    const originY = height / 2 - cam.cy * mapH;
    return { mapW, mapH, originX, originY };
  };

  // Render interactive map canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const render = () => {
      const rect = container.getBoundingClientRect();
      const width = Math.max(240, Math.floor(rect.width));
      const height = Math.max(200, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.save();
      ctx.scale(dpr, dpr);

      // Background
      ctx.fillStyle = LAYER_CONFIG[activeLayer].bg;
      ctx.fillRect(0, 0, width, height);

      const { mapW, mapH, originX, originY } = getMapMetrics(width, height, camera);
      const { tiles: visibleTiles } = computeVisibleTiles({
        layer: activeLayer,
        originX,
        originY,
        mapW,
        mapH,
        viewportW: width,
        viewportH: height,
        dpr,
      });

      const baseKey = tileKey({ layer: activeLayer, z: 0, x: 0, y: 0 });
      const baseTileImg = tileCacheRef.current.get(baseKey);

      ctx.save();
      if (activeLayer === 'surface') {
        ctx.filter = 'brightness(0.82) contrast(1.06) saturate(0.92)';
      } else if (activeLayer === 'sky') {
        ctx.filter = 'brightness(0.84) contrast(1.08)';
      }

      // Draw instant z=0 underlayer first so zooming never flashes empty
      if (baseTileImg) {
        ctx.drawImage(baseTileImg, originX, originY, mapW, mapH);
      } else {
        requestTile(baseKey, tileUrl({ layer: activeLayer, z: 0, x: 0, y: 0 }));
      }

      // Stream & draw only frustum-visible tiles for the active LOD zoom level
      let drawnHighRes = 0;
      for (const tile of visibleTiles) {
        const cached = tileCacheRef.current.get(tile.key);
        if (cached) {
          ctx.drawImage(cached, tile.dx, tile.dy, tile.dw, tile.dh);
          drawnHighRes += 1;
        } else {
          requestTile(tile.key, tile.url);
        }
      }
      ctx.restore();

      if (!baseTileImg && drawnHighRes === 0) {
        ctx.strokeStyle = 'rgba(45, 212, 191, 0.14)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 10; i++) {
          const gx = originX + (mapW / 10) * i;
          ctx.beginPath();
          ctx.moveTo(gx, originY);
          ctx.lineTo(gx, originY + mapH);
          ctx.stroke();
        }
      }


      // Subtle coordinate grid lines (every 1000 Hyrule units)
      ctx.strokeStyle = activeLayer === 'depths' ? 'rgba(167, 139, 250, 0.12)' : 'rgba(15, 23, 28, 0.22)';
      ctx.lineWidth = 1;
      for (let gx = -4000; gx <= 4000; gx += 1000) {
        const { nx } = hyruleToNormalized(gx, 0);
        const sx = originX + nx * mapW;
        ctx.beginPath();
        ctx.moveTo(sx, originY);
        ctx.lineTo(sx, originY + mapH);
        ctx.stroke();
      }
      for (let gy = -3000; gy <= 3000; gy += 1000) {
        const { ny } = hyruleToNormalized(0, gy);
        const sy = originY + ny * mapH;
        ctx.beginPath();
        ctx.moveTo(originX, sy);
        ctx.lineTo(originX + mapW, sy);
        ctx.stroke();
      }

      // Border of Hyrule frame
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(originX, originY, mapW, mapH);

      // Draw active route polyline for current layer
      const layerWaypoints = profile.activeRoute.filter((w) => w.layer === activeLayer);
      if (layerWaypoints.length >= 2) {
        ctx.save();
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        layerWaypoints.forEach((wp, idx) => {
          const { nx, ny } = hyruleToNormalized(wp.coords.x, wp.coords.y);
          const sx = originX + nx * mapW;
          const sy = originY + ny * mapH;
          if (idx === 0) ctx.moveTo(sx, sy);
          else ctx.lineTo(sx, sy);
        });
        ctx.stroke();
        ctx.restore();
      }

      // Faint mirror rings (Shrine <-> Lightroot correspondence)
      if (mirrorOverlay && camera.zoom >= 1.15) {
        ctx.strokeStyle = activeLayer === 'surface' ? 'rgba(167, 139, 250, 0.45)' : 'rgba(45, 212, 191, 0.45)';
        ctx.lineWidth = 1.25;
        for (const mp of mirrorPois) {
          const { nx, ny } = hyruleToNormalized(mp.coords.x, mp.coords.y);
          const sx = originX + nx * mapW;
          const sy = originY + ny * mapH;
          if (sx < -15 || sx > width + 15 || sy < -15 || sy > height + 15) continue;
          ctx.beginPath();
          ctx.arc(sx, sy, 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Automatic spatial clustering at lower zoom levels for high performance & clarity
      const targets: RenderedHitTarget[] = [];
      const shouldCluster = camera.zoom < 5.5;
      const cellSize = 36;
      const grid = new Map<string, { pois: MapPoi[]; sumX: number; sumY: number }>();

      for (const poi of displayPois) {
        const { nx, ny } = hyruleToNormalized(poi.coords.x, poi.coords.y);
        const sx = originX + nx * mapW;
        const sy = originY + ny * mapH;
        if (sx < -24 || sx > width + 24 || sy < -24 || sy > height + 24) continue;

        // Never cluster temples, towers, or currently selected POI
        const forceSingle =
          !shouldCluster ||
          poi.id === selectedPoiId ||
          poi.category === 'tower' ||
          poi.category === 'temple' ||
          poi.category === 'settlement';

        if (forceSingle) {
          targets.push({ poi, sx, sy, r: poi.id === selectedPoiId ? 13 : 9 });
        } else {
          const key = `${Math.floor(sx / cellSize)}_${Math.floor(sy / cellSize)}_${poi.category}`;
          const bucket = grid.get(key);
          if (bucket) {
            bucket.pois.push(poi);
            bucket.sumX += sx;
            bucket.sumY += sy;
          } else {
            grid.set(key, { pois: [poi], sumX: sx, sumY: sy });
          }
        }
      }

      for (const bucket of grid.values()) {
        const sx = bucket.sumX / bucket.pois.length;
        const sy = bucket.sumY / bucket.pois.length;
        if (bucket.pois.length === 1) {
          targets.push({ poi: bucket.pois[0], sx, sy, r: 9 });
        } else {
          targets.push({ clusterPois: bucket.pois, sx, sy, r: 12 });
        }
      }

      // Draw clusters & markers
      for (const t of targets) {
        if (t.clusterPois) {
          const cat = t.clusterPois[0].category;
          const color = CATEGORY_META[cat]?.color ?? '#2dd4bf';
          ctx.beginPath();
          ctx.arc(t.sx, t.sy, 11, 0, Math.PI * 2);
          ctx.fillStyle = '#0e171c';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = color;
          ctx.stroke();

          ctx.fillStyle = '#e6eff2';
          ctx.font = '600 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(String(t.clusterPois.length), t.sx, t.sy + 0.5);
          continue;
        }

        const poi = t.poi!;
        const isSelected = poi.id === selectedPoiId;
        const isDone = completedSet.has(poi.id) || Boolean(profile.shrineStatuses[poi.id]?.completed);
        const meta = CATEGORY_META[poi.category];

        if (isSelected) {
          ctx.beginPath();
          ctx.arc(t.sx, t.sy, 16, 0, Math.PI * 2);
          ctx.strokeStyle = '#d4af37';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        ctx.save();
        ctx.translate(t.sx, t.sy);
        ctx.fillStyle = isDone ? '#1c2b32' : '#091419';
        ctx.strokeStyle = isSelected ? '#f3d16c' : isDone ? '#4b6570' : meta.color;
        ctx.lineWidth = isSelected ? 2.4 : 1.8;

        if (poi.category === 'shrine') {
          // Authentic TotK Shrine Gate Arch silhouette
          ctx.beginPath();
          ctx.moveTo(0, -10.5);
          ctx.lineTo(8.5, -1);
          ctx.lineTo(6.5, 9);
          ctx.lineTo(-6.5, 9);
          ctx.lineTo(-8.5, -1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // Inner glowing cyan doorway / golden core
          ctx.beginPath();
          ctx.moveTo(0, -5);
          ctx.lineTo(3.5, 1);
          ctx.lineTo(2.5, 6);
          ctx.lineTo(-2.5, 6);
          ctx.lineTo(-3.5, 1);
          ctx.closePath();
          ctx.fillStyle = isDone ? '#5e7f8c' : isSelected ? '#f3d16c' : '#2dd4bf';
          ctx.fill();
        } else if (poi.category === 'lightroot') {
          // Authentic Depths Lightroot glowing bulb + root emblem
          ctx.beginPath();
          ctx.moveTo(0, -10);
          ctx.quadraticCurveTo(8, -2, 6, 4.5);
          ctx.quadraticCurveTo(0, 9.5, -6, 4.5);
          ctx.quadraticCurveTo(-8, -2, 0, -10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 1.5, 2.8, 0, Math.PI * 2);
          ctx.fillStyle = isDone ? '#5e7f8c' : '#f3d16c';
          ctx.fill();
        } else if (poi.category === 'tower') {
          // Authentic Skyview Tower spire silhouette
          ctx.beginPath();
          ctx.moveTo(0, -12);
          ctx.lineTo(4.5, -4);
          ctx.lineTo(7, 9);
          ctx.lineTo(-7, 9);
          ctx.lineTo(-4.5, -4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 1, 2.3, 0, Math.PI * 2);
          ctx.fillStyle = isDone ? '#6c8a96' : '#38bdf8';
          ctx.fill();
        } else if (poi.category === 'temple') {
          // Authentic Golden Zonai Temple Diamond Crest
          ctx.beginPath();
          ctx.moveTo(0, -11.5);
          ctx.lineTo(11.5, 0);
          ctx.lineTo(0, 11.5);
          ctx.lineTo(-11.5, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(0, -5);
          ctx.lineTo(5, 0);
          ctx.lineTo(0, 5);
          ctx.lineTo(-5, 0);
          ctx.closePath();
          ctx.fillStyle = isDone ? '#6c8a96' : '#f59e0b';
          ctx.fill();
        } else if (poi.category === 'chasm') {
          // Authentic Crimson Chasm Spiral Vortex
          ctx.beginPath();
          ctx.arc(0, 0, 8.5, 0, Math.PI * 2);
          ctx.fillStyle = '#250b10';
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
          ctx.fillStyle = '#ef4444';
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, isSelected ? 9 : 7.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = isDone ? '#6c8a96' : isSelected ? '#f3d16c' : meta.color;
          ctx.font = '700 9px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(isDone ? '✓' : meta.short, 0, 0.5);
        }

        // Label at higher zoom or for selected / towers / temples
        if (isSelected || (camera.zoom >= 2.1 && !minimapMode && !poi.acquisition) || (poi.category === 'temple' && camera.zoom >= 1.1)) {
          const label = (isPoiMasked(poi) ? 'Local protegido' : poi.namePt).replace('Santuário ', '').replace('Raiz de Luz ', '');
          ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
          const tw = ctx.measureText(label).width;
          ctx.fillStyle = 'rgba(11, 17, 20, 0.88)';
          ctx.fillRect(-tw / 2 - 5, 11, tw + 10, 17);
          ctx.strokeStyle = 'rgba(45, 212, 191, 0.35)';
          ctx.lineWidth = 1;
          ctx.strokeRect(-tw / 2 - 5, 11, tw + 10, 17);
          ctx.fillStyle = '#e6eff2';
          ctx.fillText(label, 0, 19.5);
        }

        ctx.restore();
      }

      // Draw Player Position Pin
      if (profile.currentLayer === activeLayer) {
        const { nx, ny } = hyruleToNormalized(profile.playerCoords.x, profile.playerCoords.y);
        const px = originX + nx * mapW;
        const py = originY + ny * mapH;
        ctx.save();
        ctx.translate(px, py);
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(212, 175, 55, 0.25)';
        ctx.fill();
        ctx.strokeStyle = '#d4af37';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.lineTo(5, 5);
        ctx.lineTo(0, 2);
        ctx.lineTo(-5, 5);
        ctx.closePath();
        ctx.fillStyle = '#fef08a';
        ctx.fill();
        ctx.restore();
      }

      hitTargetsRef.current = targets;
      ctx.restore();
    };

    render();
    const ro = new ResizeObserver(() => render());
    ro.observe(container);
    return () => ro.disconnect();
  }, [activeLayer, camera, displayPois, spoilers, mirrorPois, mirrorOverlay, selectedPoiId, completedSet, profile.shrineStatuses, profile.playerCoords, profile.currentLayer, profile.activeRoute, tilesLoadedTick, minimapMode]);

  // Pointer & Wheel Handlers
  const handleWheel = (e: WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.18 : 0.85;
    setCamera((c) => ({
      ...c,
      zoom: Math.min(6.5, Math.max(0.85, c.zoom * factor)),
    }));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    canvas?.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas?.removeEventListener('wheel', handleWheel);
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchStartRef.current = { dist: Math.max(1, dist), zoom: camera.zoom };
      dragRef.current.dragging = false;
      dragRef.current.moved = true;
      return;
    }

    dragRef.current = {
      dragging: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      startCx: camera.cx,
      startCy: camera.cy,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Two-finger pinch-to-zoom on smartphones & tablets
    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const curDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const scale = curDist / pinchStartRef.current.dist;
      const nextZoom = Math.min(6.5, Math.max(0.85, pinchStartRef.current.zoom * scale));
      setCamera((c) => ({ ...c, zoom: nextZoom }));
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    const { mapW, mapH, originX, originY } = getMapMetrics(rect.width, rect.height, camera);

    const nx = (mx - originX) / mapW;
    const ny = (my - originY) / mapH;
    setCursorCoords(normalizedToHyrule(Math.max(0, Math.min(1, nx)), Math.max(0, Math.min(1, ny))));

    if (dragRef.current.dragging) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
      setCamera((c) => ({
        ...c,
        cx: Math.max(0.02, Math.min(0.98, dragRef.current.startCx - dx / mapW)),
        cy: Math.max(0.02, Math.min(0.98, dragRef.current.startCy - dy / mapH)),
      }));
      return;
    }

    // Hover hit test
    const hit = hitTargetsRef.current.find((t) => Math.hypot(t.sx - mx, t.sy - my) <= t.r + 4);
    setHoveredPoiName(hit?.poi ? (isPoiMasked(hit.poi) ? 'Local protegido contra spoilers' : hit.poi.namePt) : hit?.clusterPois ? `${hit.clusterPois.length} pontos agrupados (clique para aproximar)` : null);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    const wasMoved = dragRef.current.moved;
    dragRef.current.dragging = false;
    if (wasMoved) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    // Pick closest hit target (slightly larger tap radius for touchscreens)
    let best: RenderedHitTarget | null = null;
    let bestDist = Infinity;
    const extraRadius = e.pointerType === 'touch' ? 12 : 6;
    for (const t of hitTargetsRef.current) {
      const d = Math.hypot(t.sx - mx, t.sy - my);
      if (d <= t.r + extraRadius && d < bestDist) {
        bestDist = d;
        best = t;
      }
    }

    if (best?.clusterPois) {
      const first = best.clusterPois[0];
      const { nx, ny } = hyruleToNormalized(first.coords.x, first.coords.y);
      setCamera((c) => ({ cx: nx, cy: ny, zoom: Math.min(6, c.zoom * 1.9) }));
    } else if (best?.poi) {
      setSelectedPoiId(best.poi.id);
      onSelectPoiExternal?.(best.poi.id);
    }
  };

  const applyPreset = (presetId: string) => {
    setActivePresetId(presetId);
    setChestsOnly(presetId === 'preset-chests');
    setSelectedPoiId(null);
    setResultLimit(10);
    const builtIn = MAP_PRESETS.find((p) => p.id === presetId);
    if (builtIn) {
      setSelectedCategories(builtIn.categories);
      if (builtIn.layer) setActiveLayer(builtIn.layer);
      return;
    }
    const custom = overlay.customPresets.find((p) => p.id === presetId);
    if (custom) {
      setSelectedCategories(custom.categories);
      setHideCompleted(custom.hideCompleted);
    }
  };

  const toggleCategory = (cat: PoiCategory) => {
    setActivePresetId('');
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const togglePoiCompleted = (poi: MapPoi) => {
    onUpdateProfile((p) => {
      const exists = p.completedPoiIds.includes(poi.id);
      const completedPoiIds = exists
        ? p.completedPoiIds.filter((id) => id !== poi.id)
        : [...p.completedPoiIds, poi.id];
      const shrineStatuses = { ...p.shrineStatuses };
      if (poi.category === 'shrine') {
        const cur = shrineStatuses[poi.id] ?? { discovered: true, activated: true, completed: false, chestLooted: false };
        shrineStatuses[poi.id] = { ...cur, discovered: true, activated: true, completed: !exists };
      }
      return { ...p, completedPoiIds, shrineStatuses };
    });
  };

  const updateShrineStep = (poiId: string, field: 'discovered' | 'activated' | 'completed' | 'chestLooted') => {
    onUpdateProfile((p) => {
      const cur = p.shrineStatuses[poiId] ?? { discovered: false, activated: false, completed: false, chestLooted: false };
      const next = { ...cur, [field]: !cur[field] };
      const completedPoiIds = next.completed
        ? Array.from(new Set([...p.completedPoiIds, poiId]))
        : p.completedPoiIds.filter((id) => id !== poiId);
      return {
        ...p,
        completedPoiIds,
        shrineStatuses: { ...p.shrineStatuses, [poiId]: next },
      };
    });
  };

  const addPoiToRoute = (poi: MapPoi) => {
    onUpdateProfile((p) => {
      if (p.activeRoute.some((w) => w.poiId === poi.id)) return p;
      return {
        ...p,
        activeRoute: [
          ...p.activeRoute,
          { id: `wp-${Date.now()}`, poiId: poi.id, namePt: poi.namePt, layer: poi.layer, coords: poi.coords },
        ],
      };
    });
    setRoutePanelOpen(true);
  };

  const setPlayerHere = (coords: Coordinates3D, region: string, layer: MapLayer) => {
    onUpdateProfile((p) => ({
      ...p,
      playerCoords: coords,
      currentRegion: region,
      currentLayer: layer,
    }));
  };

  const handleCopyCoords = async (coords: Coordinates3D, altitudeKnown = true) => {
    try {
      await navigator.clipboard.writeText(formatCoords(coords, altitudeKnown));
      setCopiedCoords(true);
      setTimeout(() => setCopiedCoords(false), 1600);
    } catch {
      setCopiedCoords(false);
    }
  };

  const jumpToMirror = () => {
    if (!selectedMirrorPoi) return;
    setActiveLayer(selectedMirrorPoi.layer);
    setSelectedPoiId(selectedMirrorPoi.id);
    if (!selectedCategories.includes(selectedMirrorPoi.category)) {
      setSelectedCategories((prev) => [...prev, selectedMirrorPoi.category]);
    }
    const { nx, ny } = hyruleToNormalized(selectedMirrorPoi.coords.x, selectedMirrorPoi.coords.y);
    setCamera((c) => ({ cx: nx, cy: ny, zoom: Math.max(c.zoom, 2.2) }));
  };

  const routeTotalDistance = useMemo(() => {
    let total = 0;
    for (let i = 1; i < profile.activeRoute.length; i++) {
      total += distance2D(profile.activeRoute[i - 1].coords, profile.activeRoute[i].coords);
    }
    return total;
  }, [profile.activeRoute]);

  return (
    <div className="relative flex h-full w-full overflow-hidden bg-[#0b1114]" data-testid="hyrule-map-view">
      {/* Collapsible Filter Sidebar (Bottom Sheet on Smartphones, Left Rail on Desktop) */}
      {!minimapMode && filterOpen && (
        <aside
          aria-label="Filtros do mapa"
          className="fixed lg:static inset-x-0 bottom-0 lg:inset-auto w-full lg:w-64 shrink-0 max-h-[75vh] lg:max-h-full h-auto lg:h-full bg-[#10191e] border-t lg:border-t-0 lg:border-r border-[#22353f] rounded-t-xl lg:rounded-none flex flex-col overflow-hidden z-30 lg:z-10 shadow-2xl lg:shadow-none"
        >
          <div className="px-4 py-3 border-b border-[#22353f] flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[#e6eff2]">Filtros de Hyrule</h2>
              <p className="text-xs text-[#7c9aa6] tabular-nums">
                {filteredPois.length} {filteredPois.length === 1 ? 'marcador visível' : 'marcadores visíveis'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFilterOpen(false)}
              aria-label="Recolher filtros"
              className="p-1.5 rounded text-[#8da9b5] hover:text-[#e6eff2] hover:bg-[#192830] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 space-y-3 overflow-y-auto flex-1">
            {/* Search inside filters */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6c8a96] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={filterSearch}
                onChange={e => { setFilterSearch(e.target.value); setResultLimit(10); setSelectedPoiId(null); }}
                placeholder="Item, local ou coordenadas"
                aria-label="Filtrar marcadores do mapa"
                className="w-full bg-[#0b1216] border border-[#243740] rounded px-8 py-1.5 text-xs text-[#e6eff2] placeholder-[#5e7c88] focus:outline-none focus:border-[#2dd4bf]"
              />
              {filterSearch && (
                <button
                  type="button"
                  onClick={() => setFilterSearch('')}
                  aria-label="Limpar busca do mapa"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-[#6c8a96] hover:text-[#e6eff2]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Presets */}
            <div>
              <label htmlFor="map-preset-select" className="block text-xs font-medium text-[#95b1bd] mb-1">
                Predefinições rápidas
              </label>
              <select
                id="map-preset-select"
                value={activePresetId}
                onChange={(e) => applyPreset(e.target.value)}
                className="w-full bg-[#0b1216] border border-[#243740] rounded px-2.5 py-1.5 text-xs text-[#e6eff2] focus:outline-none focus:border-[#2dd4bf]"
              >
                <option value="">Filtros personalizados</option>
                {MAP_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
                {overlay.customPresets.map((cp) => (
                  <option key={cp.id} value={cp.id}>
                    Personalizado: {cp.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Region Filter */}
            <div>
              <label htmlFor="map-region-select" className="block text-xs font-medium text-[#95b1bd] mb-1">
                Região
              </label>
              <select
                id="map-region-select"
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="w-full bg-[#0b1216] border border-[#243740] rounded px-2.5 py-1.5 text-xs text-[#e6eff2] focus:outline-none focus:border-[#2dd4bf]"
              >
                <option value="ALL">Todas as 10 regiões</option>
                {MAP_REGIONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            {/* Global Toggles */}
            <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#1e2f38]">
              <button
                type="button"
                onClick={() => { setSelectedCategories(ALL_CATEGORIES); setChestsOnly(false); setActivePresetId('preset-all'); }}
                className="text-xs text-[#2dd4bf] hover:underline whitespace-nowrap"
              >
                Marcar tudo
              </button>
              <button
                type="button"
                onClick={() => { setSelectedCategories([]); setSelectedPoiId(null); setActivePresetId(''); }}
                className="text-xs text-[#8da9b5] hover:text-[#e6eff2] whitespace-nowrap"
              >
                Desmarcar tudo
              </button>
              <label className="flex items-center gap-1.5 text-xs text-[#b7ced7] cursor-pointer">
                <input
                  type="checkbox"
                  checked={hideCompleted}
                  onChange={(e) => setHideCompleted(e.target.checked)}
                  className="accent-[#2dd4bf]"
                />
                Ocultar feitos
              </label>
            </div>

            <label className="flex items-center gap-2 text-sm text-[#c5d9e0]">
              <input type="checkbox" checked={chestsOnly} onChange={e => {
                setChestsOnly(e.target.checked);
                if (e.target.checked) setSelectedCategories(previous =>
                  Array.from(new Set<PoiCategory>([...previous, 'chest', 'armor', 'weapon']))
                );
                setSelectedPoiId(null);
                setActivePresetId('');
              }} className="accent-[#2dd4bf]" />
              Só baús, inclusive de equipamento
            </label>

            {filterSearch.trim() && (
              <section className="space-y-2" aria-label="Resultados do filtro">
                {filteredPois.length ? filteredPois.slice(0, resultLimit).map(poi => (
                  <button type="button" key={poi.id} onClick={() => centerPoi(poi)}
                    className="block w-full rounded border border-[#29454d] bg-[#14252b] p-2 text-left hover:border-[#5ccfbf]">
                    <span className="block text-xs font-semibold text-[#e6eff2]">{poi.namePt}</span>
                    <span className="block text-xs text-[#a1bac3]">{formatPoiCoords(poi)}</span>
                  </button>
                )) : <p className="rounded border border-[#29454d] p-2 text-xs text-[#a1bac3]">
                  Nenhum resultado nesta camada e nestas categorias. Experimente ativar mais tipos de marcador.
                </p>}
                {filteredPois.length > resultLimit && (
                  <button type="button" className="text-xs text-[#2dd4bf]" onClick={() => setResultLimit(n => n + 10)}>
                    Mostrar mais resultados
                  </button>
                )}
              </section>
            )}

            {/* Category Checkboxes */}
            <div className="space-y-1">
              {ALL_CATEGORIES.map((cat) => {
                const stats = layerCategoryCounts[cat] ?? { total: 0, done: 0 };
                if (stats.total === 0) return null;
                const checked = selectedCategories.includes(cat);
                const meta = CATEGORY_META[cat];
                return (
                  <label
                    key={cat}
                    className={`flex items-center justify-between px-2 py-1.5 rounded text-xs cursor-pointer transition-colors ${
                      checked ? 'bg-[#16242b] text-[#e6eff2]' : 'text-[#7c9aa6] hover:bg-[#132026]'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCategory(cat)}
                        className="accent-[#2dd4bf] shrink-0"
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: meta.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{meta.label.replace(/\s*\(\d+\)/, '')}</span>
                    </span>
                    <span className="font-mono-tabular text-[11px] text-[#7c9aa6] ml-2 shrink-0">
                      {stats.done}/{stats.total}
                    </span>
                  </label>
                );
              })}
            </div>

            {/* Save Custom Filter Combination */}
            <div className="pt-2 border-t border-[#1e2f38]">
              <p className="text-xs font-medium text-[#95b1bd] mb-1.5">Salvar combinação atual</p>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={customPresetName}
                  onChange={(e) => setCustomPresetName(e.target.value)}
                  placeholder="Ex: Rota Hebra"
                  aria-label="Nome da predefinição personalizada"
                  className="flex-1 min-w-0 bg-[#0b1216] border border-[#243740] rounded px-2 py-1 text-xs text-[#e6eff2] placeholder-[#5e7c88] focus:outline-none focus:border-[#2dd4bf]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!customPresetName.trim()) return;
                    onSaveCustomPreset(customPresetName.trim(), selectedCategories, hideCompleted);
                    setCustomPresetName('');
                  }}
                  className="px-2.5 py-1 text-xs font-medium rounded bg-[#1d333b] text-[#2dd4bf] hover:bg-[#24424d] whitespace-nowrap shrink-0"
                >
                  Salvar
                </button>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Interactive Cartographic Canvas Stage */}
      <div ref={containerRef} className="relative flex-1 h-full overflow-hidden select-none">
        <canvas
          ref={canvasRef}
          data-testid="hyrule-map-canvas"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={e => {
            activePointersRef.current.delete(e.pointerId);
            pinchStartRef.current = null;
            dragRef.current.dragging = false;
          }}
          className="w-full h-full block touch-none cursor-grab active:cursor-grabbing"
        />

        {/* Top-Left Floating Map Controls (Layer Switcher + Filter Toggle + Mirror Toggle) */}
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2 z-10">
          {!minimapMode && !filterOpen && (
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#10191e]/95 border border-[#243740] text-xs font-medium text-[#e6eff2] hover:border-[#2dd4bf] whitespace-nowrap shrink-0"
            >
              <Filter className="w-3.5 h-3.5 text-[#2dd4bf]" />
              Filtros ({filteredPois.length})
            </button>
          )}

          <div
            role="tablist"
            aria-label="Camadas do mapa de Hyrule"
            className="flex items-center p-0.5 rounded bg-[#10191e]/95 border border-[#243740]"
          >
            {(['sky', 'surface', 'depths'] as MapLayer[]).map((layer) => {
              const active = activeLayer === layer;
              return (
                <button
                  key={layer}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => { setActiveLayer(layer); setSelectedPoiId(null); setResultLimit(10); }}
                  className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#2dd4bf] text-[#081316]'
                      : 'text-[#9bb5c0] hover:text-[#e6eff2]'
                  }`}
                >
                  {LAYER_CONFIG[layer].label}
                </button>
              );
            })}
          </div>

          {!minimapMode && activeLayer !== 'sky' && (
            <button
              type="button"
              onClick={() => setMirrorOverlay((v) => !v)}
              aria-pressed={mirrorOverlay}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                mirrorOverlay
                  ? 'bg-[#172b33]/95 border-[#2dd4bf]/60 text-[#2dd4bf]'
                  : 'bg-[#10191e]/95 border-[#243740] text-[#9bb5c0] hover:text-[#e6eff2]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Modo Espelho
            </button>
          )}

          {!minimapMode && (
            <button
              type="button"
              onClick={() => setRoutePanelOpen((v) => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                routePanelOpen
                  ? 'bg-[#2a2312]/95 border-[#d4af37]/70 text-[#f3d16c]'
                  : 'bg-[#10191e]/95 border-[#243740] text-[#9bb5c0] hover:text-[#e6eff2]'
              }`}
            >
              <Route className="w-3.5 h-3.5" />
              Rota ({profile.activeRoute.length})
            </button>
          )}
        </div>

        {/* Bottom-Left Live Coordinate HUD & Hover Readout */}
        <div className="absolute bottom-3 left-3 right-14 flex flex-col items-start gap-1.5 pointer-events-none z-10">
          {hoveredPoiName && (
            <div className="px-2.5 py-1 rounded bg-[#0c1418]/92 border border-[#243740] text-xs font-medium text-[#e6eff2] max-w-xs truncate">
              {hoveredPoiName}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-3 py-1.5 rounded bg-[#0c1418]/92 border border-[#243740] text-xs text-[#9bb5c0]">
            <span className="font-mono-tabular text-[#e6eff2]">
              X {cursorCoords.x} · Y {cursorCoords.y}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-[#d4af37]">
              Link ({profile.playerCoords.x}, {profile.playerCoords.y})
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              Zoom {camera.zoom.toFixed(1)}×
            </span>
          </div>
        </div>

        {/* Bottom-Right Zoom & Recenter Controls */}
        <div className="absolute bottom-3 right-3 flex flex-col gap-1 z-10">
          <button
            type="button"
            onClick={() => setCamera((c) => ({ ...c, zoom: Math.min(6.5, c.zoom * 1.35) }))}
            aria-label="Aproximar mapa"
            className="p-2 rounded bg-[#10191e]/95 border border-[#243740] text-[#e6eff2] hover:border-[#2dd4bf]"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setCamera((c) => ({ ...c, zoom: Math.max(0.85, c.zoom / 1.35) }))}
            aria-label="Afastar mapa"
            className="p-2 rounded bg-[#10191e]/95 border border-[#243740] text-[#e6eff2] hover:border-[#2dd4bf]"
          >
            <Minus className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              const { nx, ny } = hyruleToNormalized(profile.playerCoords.x, profile.playerCoords.y);
              setActiveLayer(profile.currentLayer);
              setCamera({ cx: nx, cy: ny, zoom: 2.2 });
            }}
            aria-label="Centralizar em Link"
            className="p-2 rounded bg-[#10191e]/95 border border-[#243740] text-[#d4af37] hover:border-[#d4af37]"
          >
            <Crosshair className="w-4 h-4" />
          </button>
        </div>

        {/* Floating Route Planner Drawer */}
        {!minimapMode && routePanelOpen && (
          <div className="absolute top-14 left-3 w-[calc(100%-1.5rem)] max-w-80 max-h-[65%] bg-[#10191e]/96 border border-[#2b3f4a] rounded-md flex flex-col overflow-hidden z-20 shadow-2xl">
            <div className="px-3.5 py-2.5 border-b border-[#22353f] flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold text-[#f3d16c]">Planejador de Rota</h3>
                <p className="text-[11px] text-[#8da9b5] font-mono-tabular">
                  {routeTotalDistance.toLocaleString('pt-BR')} m em linha reta · ~{Math.max(1, Math.round(routeTotalDistance / 900))} min de Hoverbike
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRoutePanelOpen(false)}
                aria-label="Fechar planejador de rota"
                className="p-1 text-[#8da9b5] hover:text-[#e6eff2]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 overflow-y-auto space-y-2">
              <p className="text-[11px] text-[#7c9aa6] leading-relaxed">
                Sugestão aproximada por proximidade. Considere relevo, clima, cavernas e abismos ao navegar entre pontos.
              </p>
              {profile.activeRoute.length === 0 ? (
                <p className="text-xs text-[#6c8a96] py-3 text-center">
                  Clique em qualquer marcador no mapa e escolha “Adicionar à rota”.
                </p>
              ) : (
                profile.activeRoute.map((wp, idx) => (
                  <div
                    key={wp.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-2 rounded bg-[#0c1418] border border-[#1f313b]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setActiveLayer(wp.layer);
                        setSelectedPoiId(wp.poiId);
                        const { nx, ny } = hyruleToNormalized(wp.coords.x, wp.coords.y);
                        setCamera((c) => ({ cx: nx, cy: ny, zoom: Math.max(c.zoom, 2.2) }));
                      }}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="text-xs font-medium text-[#e6eff2] truncate">
                        {idx + 1}. {wp.namePt}
                      </div>
                      <div className="text-[11px] text-[#7c9aa6] font-mono-tabular">
                        {LAYER_CONFIG[wp.layer].label} · {wp.coords.x}, {wp.coords.y}
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remover ${wp.namePt} da rota`}
                      onClick={() =>
                        onUpdateProfile((p) => ({
                          ...p,
                          activeRoute: p.activeRoute.filter((x) => x.id !== wp.id),
                        }))
                      }
                      className="p-1 text-[#7c9aa6] hover:text-[#fb7185]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))
              )}
              {profile.activeRoute.length > 0 && (
                <button
                  type="button"
                  onClick={() => onUpdateProfile((p) => ({ ...p, activeRoute: [] }))}
                  className="w-full py-1.5 text-xs text-[#fb7185] hover:bg-[#2a151b] rounded border border-[#3a1f28] transition-colors"
                >
                  Limpar rota
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Contextual POI Details Drawer (Bottom Sheet on Smartphones, Right Rail on Desktop) */}
      {!minimapMode && selectedPoi && (
        <aside
          aria-label="Detalhes do marcador selecionado"
          className="fixed lg:static inset-x-0 bottom-0 lg:inset-auto w-full lg:w-72 shrink-0 max-h-[72vh] lg:max-h-full h-auto lg:h-full bg-[#10191e] border-t lg:border-t-0 lg:border-l border-[#22353f] rounded-t-xl lg:rounded-none flex flex-col overflow-hidden z-30 lg:z-10 shadow-2xl lg:shadow-none"
        >
          <div className="px-4 py-3 border-b border-[#22353f] flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs text-[#2dd4bf] truncate">
                {CATEGORY_META[selectedPoi.category].label.replace(/\s*\(\d+\)/, '')} · {selectedPoi.region}
              </p>
              <h2 className="text-base font-semibold text-[#e6eff2] leading-snug mt-0.5">
                {isPoiMasked(selectedPoi) ? 'Local protegido contra spoilers' : selectedPoi.namePt}
              </h2>
              <p className="text-xs text-[#7c9aa6]">
                {isPoiMasked(selectedPoi) ? 'Revele abaixo para visualizar detalhes' : selectedPoi.nameEn}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedPoiId(null);
                onSelectPoiExternal?.(null);
              }}
              aria-label="Fechar detalhes do marcador"
              className="p-1.5 rounded text-[#8da9b5] hover:text-[#e6eff2] hover:bg-[#192830]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-4 space-y-4 overflow-y-auto flex-1">
            {isPoiMasked(selectedPoi) ? (
              <div className="p-4 rounded bg-[#0c1418] border border-[#2a3f4a] space-y-3">
                <div className="flex items-center gap-2 text-sm font-medium text-[#f3d16c]">
                  <EyeOff className="w-4 h-4 shrink-0" />
                  <span>Proteção contra spoilers ativa</span>
                </div>
                <p className="text-xs text-[#9bb5c0] leading-relaxed">
                  Este marcador excede o nível de assistência configurado (Nível {spoilers.level}) ou pertence a um tópico ocultado.
                </p>
                <button
                  type="button"
                  onClick={() => onRevealSpoiler(selectedPoi.id)}
                  className="w-full py-2 px-3 rounded bg-[#1b333b] text-[#2dd4bf] text-xs font-medium hover:bg-[#23434d] flex items-center justify-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Revelar apenas este ponto
                </button>
              </div>
            ) : (
              <>
                {selectedPoi.acquisition && selectedPoi.accessNotes && <p className="text-sm text-[#c3d8df] leading-relaxed">{selectedPoi.accessNotes}</p>}
                {selectedPoi.image && (
                  <SafeImage
                    src={selectedPoi.image}
                    alt={selectedPoi.namePt}
                    className="w-full h-36 object-cover rounded border border-[#22353f]"
                  />
                )}

                {/* Coordinates & Quick Actions */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs bg-[#0c1418] border border-[#1f313b] rounded px-3 py-2">
                    <span className="font-mono-tabular text-[#e6eff2]">
                      {formatPoiCoords(selectedPoi)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyCoords(selectedPoi.coords, selectedPoi.altitudeKnown)}
                      className="flex items-center gap-1 text-[#2dd4bf] hover:underline whitespace-nowrap"
                    >
                      {copiedCoords ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedCoords ? 'Copiado' : 'Copiar'}
                    </button>
                  </div>

                  <div className="text-xs text-[#8da9b5] flex items-center gap-2 flex-wrap">
                    <span>{LAYER_CONFIG[selectedPoi.layer].label}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      {distance2D(profile.playerCoords, selectedPoi.coords).toLocaleString('pt-BR')} m de Link
                    </span>
                    {selectedPoi.nearestTeleport && <span>Teletransporte: {selectedPoi.nearestTeleport}</span>}
                  </div>
                </div>

                {/* Primary Actions Row */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={selectedPoi.acquisition === 'reference'}
                    onClick={() => togglePoiCompleted(selectedPoi)}
                    className={`py-2 px-3 rounded text-xs font-medium flex items-center justify-center gap-1.5 border transition-colors whitespace-nowrap ${
                      completedSet.has(selectedPoi.id)
                        ? 'bg-[#12332a] border-[#2dd4bf]/50 text-[#2dd4bf]'
                        : 'bg-[#15232a] border-[#263c47] text-[#e6eff2] hover:border-[#2dd4bf]'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {selectedPoi.acquisition === 'chest' ? (completedSet.has(selectedPoi.id) ? 'Baú coletado' : 'Marcar baú coletado') : completedSet.has(selectedPoi.id) ? 'Concluído' : 'Marcar concluído'}
                  </button>

                  <button
                    type="button"
                    onClick={() => addPoiToRoute(selectedPoi)}
                    className="py-2 px-3 rounded text-xs font-medium flex items-center justify-center gap-1.5 bg-[#15232a] border border-[#263c47] text-[#f3d16c] hover:border-[#d4af37] whitespace-nowrap"
                  >
                    <Route className="w-3.5 h-3.5" />
                    Adicionar à rota
                  </button>

                  <button
                    type="button"
                    onClick={() => setPlayerHere(selectedPoi.coords, selectedPoi.region, selectedPoi.layer)}
                    className="py-1.5 px-3 rounded text-xs text-[#9bb5c0] bg-[#0d161b] border border-[#20323c] hover:text-[#e6eff2] flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Navigation className="w-3.5 h-3.5" />
                    Estou aqui
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateProfile((p) => ({
                        ...p,
                        favorites: p.favorites.includes(selectedPoi.id)
                          ? p.favorites.filter((x) => x !== selectedPoi.id)
                          : [...p.favorites, selectedPoi.id],
                      }))
                    }
                    className={`py-1.5 px-3 rounded text-xs border flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      profile.favorites.includes(selectedPoi.id)
                        ? 'bg-[#2a2211] border-[#d4af37]/60 text-[#f3d16c]'
                        : 'bg-[#0d161b] border-[#20323c] text-[#9bb5c0] hover:text-[#e6eff2]'
                    }`}
                  >
                    <Star className="w-3.5 h-3.5" />
                    {profile.favorites.includes(selectedPoi.id) ? 'Favorito' : 'Favoritar'}
                  </button>
                </div>

                {/* Shrine <-> Lightroot Mirror Link */}
                {selectedMirrorPoi && (
                  <div className="p-3 rounded bg-[#0c161b] border border-[#24444d] flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#2dd4bf]">Regra do Espelho (mesmo X, Y)</p>
                      <p className="text-xs font-medium text-[#e6eff2] truncate">
                        {selectedMirrorPoi.namePt}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={jumpToMirror}
                      className="px-2.5 py-1.5 rounded bg-[#18333b] text-[#2dd4bf] text-xs font-medium hover:bg-[#1f434d] whitespace-nowrap shrink-0"
                    >
                      Ir ao espelho
                    </button>
                  </div>
                )}

                {/* Granular Shrine Status */}
                {selectedPoi.category === 'shrine' && (
                  <div className="p-3 rounded bg-[#0c1418] border border-[#1f313b] space-y-2">
                    <h3 className="text-xs font-semibold text-[#b7ced7]">Progresso do Santuário</h3>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      {(
                        [
                          ['discovered', 'Descoberto'],
                          ['activated', 'Ativado'],
                          ['completed', 'Concluído'],
                          ['chestLooted', 'Baú coletado'],
                        ] as const
                      ).map(([field, label]) => {
                        const checked = Boolean(profile.shrineStatuses[selectedPoi.id]?.[field]);
                        return (
                          <label key={field} className="flex items-center gap-2 text-[#c8dce3] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => updateShrineStep(selectedPoi.id, field)}
                              className="accent-[#2dd4bf]"
                            />
                            {label}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Progressive Spoiler Assistance */}
                {!selectedPoi.acquisition && <div className="space-y-2.5">
                  <div className="p-3 rounded bg-[#0c1418] border border-[#1f313b]">
                    <p className="text-xs font-semibold text-[#2dd4bf] mb-1">Nível 1 · Dica Sutil</p>
                    <p className="text-xs text-[#c5d9e0] leading-relaxed">{selectedPoi.hintSubtle}</p>
                  </div>

                  {spoilers.level >= 2 ? (
                    <div className="p-3 rounded bg-[#0c1418] border border-[#1f313b]">
                      <p className="text-xs font-semibold text-[#38bdf8] mb-1">Nível 2 · Ajuda Direcionada</p>
                      <p className="text-xs text-[#c5d9e0] leading-relaxed">{selectedPoi.hintGuided}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-[#6c8a96]">
                      Ajuda direcionada oculta (modo Dicas Sutis). Altere no topo para Nível 2 ou 3.
                    </p>
                  )}

                  {spoilers.level >= 3 ? (
                    <div className="p-3 rounded bg-[#0c1418] border border-[#2a3b34]">
                      <p className="text-xs font-semibold text-[#f3d16c] mb-1">Nível 3 · Solução Completa</p>
                      <p className="text-xs text-[#d6e5ea] leading-relaxed">{selectedPoi.fullSolution}</p>
                    </div>
                  ) : null}
                </div>}

                {/* Rewards & Gear */}
                {selectedPoi.rewards && selectedPoi.rewards.length > 0 && (
                  <div className="space-y-1">
                    <h3 className="text-xs font-semibold text-[#95b1bd]">Recompensas</h3>
                    <p className="text-xs text-[#d6e5ea]">{selectedPoi.rewards.join(' · ')}</p>
                  </div>
                )}

                {selectedPoi.recommendedGear && selectedPoi.recommendedGear.length > 0 && (
                  <div className="space-y-1">
                    <h3 className="text-xs font-semibold text-[#95b1bd]">Preparo recomendado</h3>
                    <p className="text-xs text-[#d6e5ea]">{selectedPoi.recommendedGear.join(' · ')}</p>
                  </div>
                )}

                {/* Personal Note */}
                <div className="space-y-1">
                  <label htmlFor="poi-note-input" className="block text-xs font-semibold text-[#95b1bd]">
                    Anotação pessoal
                  </label>
                  <textarea
                    id="poi-note-input"
                    rows={2}
                    value={profile.notes[selectedPoi.id] ?? ''}
                    onChange={(e) =>
                      onUpdateProfile((p) => ({
                        ...p,
                        notes: { ...p.notes, [selectedPoi.id]: e.target.value },
                      }))
                    }
                    placeholder="Escreva lembretes sobre este local..."
                    className="w-full bg-[#0b1216] border border-[#243740] rounded p-2 text-xs text-[#e6eff2] placeholder-[#5e7c88] focus:outline-none focus:border-[#2dd4bf]"
                  />
                </div>

                <p className="text-[11px] text-[#607d89] pt-2 border-t border-[#1e2f38]">
                  Fonte: {selectedPoi.sourceUrl ? <a href={selectedPoi.sourceUrl} target="_blank" rel="noreferrer" className="text-[#8ee6d1] underline">{selectedPoi.sourceRef}</a> : selectedPoi.sourceRef}
                  {selectedPoi.gameVersion && ` · v${selectedPoi.gameVersion}`}
                </p>
              </>
            )}
          </div>
        </aside>
      )}
    </div>
  );
};
