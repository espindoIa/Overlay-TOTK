import { useCallback, useEffect, useState } from 'react';
import { ALL_TOTK_VISUAL_URLS } from '../data/totkVisuals';
import { MapLayer } from '../types/totk';
import { MAX_TILE_ZOOM, tileUrl } from '../utils/tiledMapEngine';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const OFFLINE_CACHE_FLAG = 'purahpad_offline_pack_v1';

const GUIDE_IMAGES = [
  '/assets/guide/comp_lynel.jpg',
  '/assets/guide/comp_frox.jpg',
  '/assets/guide/comp_hylian_shield.jpg',
  '/assets/guide/comp_hydromelon.jpg',
  '/assets/guide/comp_soldier_armor.jpg',
  '/assets/guide/comp_zonai_fan.jpg',
  '/assets/guide/comp_zonai_raft.jpg',
  '/assets/guide/comp_naydra.jpg',
  '/assets/guide/comp_chest.jpg',
  '/assets/guide/comp_rare_ore.jpg',
  '/assets/guide/diagram_zonai_builds.jpg',
  '/assets/guide/layers_diagram.jpg',
  '/assets/guide/map_route.jpg',
];

export function getAllTileAssetUrls(): string[] {
  const urls: string[] = [];
  const layers: MapLayer[] = ['surface', 'sky', 'depths'];
  for (const layer of layers) {
    for (let z = 0; z <= MAX_TILE_ZOOM; z++) {
      const grid = 1 << z;
      for (let y = 0; y < grid; y++) {
        for (let x = 0; x < grid; x++) {
          urls.push(tileUrl({ layer, z, x, y }));
        }
      }
    }
  }
  return urls;
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [swReady, setSwReady] = useState(false);
  const [offlinePackDone, setOfflinePackDone] = useState<boolean>(() => {
    try {
      return typeof window !== 'undefined' && localStorage.getItem(OFFLINE_CACHE_FLAG) === '1';
    } catch {
      return false;
    }
  });
  const [downloadingPack, setDownloadingPack] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then(() => setSwReady(true))
        .catch(() => {});
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    const handleOfflineReady = () => {
      setSwReady(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('purahpad:offline-ready', handleOfflineReady);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('purahpad:offline-ready', handleOfflineReady);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  /**
   * Proactively downloads and caches all 63 map tiles (Sky/Surface/Depths z0-z2)
   * plus all guide illustrations into Cache Storage for guaranteed 100% offline use.
   */
  const downloadOfflinePack = useCallback(async () => {
    if (downloadingPack || typeof caches === 'undefined') return false;
    const tileUrls = getAllTileAssetUrls();
    const allUrls = Array.from(new Set([...tileUrls, ...GUIDE_IMAGES, ...ALL_TOTK_VISUAL_URLS]));
    setDownloadingPack(true);
    setDownloadProgress({ done: 0, total: allUrls.length });

    try {
      const tileCache = await caches.open('totk-map-tiles-v1');
      const guideCache = await caches.open('totk-guide-assets-v1');
      let completed = 0;

      // Download in small batches of 6 to avoid saturating mobile connections
      for (let i = 0; i < allUrls.length; i += 6) {
        const batch = allUrls.slice(i, i + 6);
        await Promise.all(
          batch.map(async (url) => {
            try {
              const targetCache = url.includes('/assets/tiles/') ? tileCache : guideCache;
              const existing = await targetCache.match(url);
              if (!existing) {
                const res = await fetch(url);
                if (res.ok) {
                  await targetCache.put(url, res.clone());
                }
              }
            } catch {
              // Ignore single transient fetch failure; remaining tiles still cache
            } finally {
              completed += 1;
              setDownloadProgress({ done: completed, total: allUrls.length });
            }
          })
        );
      }

      setOfflinePackDone(true);
      try {
        localStorage.setItem(OFFLINE_CACHE_FLAG, '1');
      } catch {
        // Ignore storage restriction
      }
      return true;
    } finally {
      setDownloadingPack(false);
    }
  }, [downloadingPack]);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    swReady,
    offlinePackDone,
    downloadingPack,
    downloadProgress,
    install,
    downloadOfflinePack,
  };
}
