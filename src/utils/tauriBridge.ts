/**
 * Safe runtime bridge for Tauri v2 Windows 11 native overlay IPC.
 * Calls native Rust commands when running inside Tauri WebView2,
 * and returns structured offline status when running in a standard web browser.
 */

export interface EmulatorWindowInfo {
  found: boolean;
  emulatorName: string | null;
  windowTitle: string | null;
  x: number;
  y: number;
  width: number;
  height: number;
  isBorderlessFullscreen: boolean;
}

interface TauriInternals {
  invoke: <T = unknown>(cmd: string, args?: Record<string, unknown>) => Promise<T>;
}

declare global {
  interface Window {
    __TAURI_INTERNALS__?: TauriInternals;
  }
}

export function isTauriDesktopRuntime(): boolean {
  return typeof window !== 'undefined' && Boolean(window.__TAURI_INTERNALS__?.invoke);
}

export async function invokeNativeClickThrough(enabled: boolean): Promise<boolean> {
  if (!isTauriDesktopRuntime()) return false;
  try {
    await window.__TAURI_INTERNALS__!.invoke('set_click_through', { enabled });
    return true;
  } catch {
    return false;
  }
}

export async function invokeNativeAutoDock(enabled: boolean, preferredEmulator: string): Promise<boolean> {
  if (!isTauriDesktopRuntime()) return false;
  try {
    await window.__TAURI_INTERNALS__!.invoke('set_auto_dock', { enabled, preferredEmulator });
    return true;
  } catch {
    return false;
  }
}

export async function invokeDetectEmulatorWindow(): Promise<EmulatorWindowInfo> {
  if (!isTauriDesktopRuntime()) {
    return {
      found: false,
      emulatorName: null,
      windowTitle: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      isBorderlessFullscreen: false,
    };
  }
  try {
    return await window.__TAURI_INTERNALS__!.invoke<EmulatorWindowInfo>('get_detected_emulator');
  } catch {
    return {
      found: false,
      emulatorName: null,
      windowTitle: null,
      x: 0,
      y: 0,
      width: 0,
      height: 0,
      isBorderlessFullscreen: false,
    };
  }
}

type OverlayEvents = {
  'overlay://click-through-changed': boolean;
  'overlay://open-quick-search': null;
  'overlay://toggle-map-mode': null;
};

declare global {
  interface Window {
    __TAURI__?: {
      event: {
        listen: <T>(name: string, listener: (event: { payload: T }) => void) => Promise<() => void>;
      };
    };
  }
}

export function listenOverlayEvent<K extends keyof OverlayEvents>(
  name: K,
  listener: (payload: OverlayEvents[K]) => void
): () => void {
  let disposed = false;
  let unlisten: (() => void) | undefined;
  void window.__TAURI__?.event.listen<OverlayEvents[K]>(name, event => {
    if (!disposed) listener(event.payload);
  }).then(stop => {
    if (disposed) stop();
    else unlisten = stop;
  }).catch(error => console.warn('Evento do overlay indisponível', name, error));
  return () => {
    disposed = true;
    unlisten?.();
  };
}

export async function nativeWindowAction(action: 'close' | 'minimize'): Promise<void> {
  await window.__TAURI_INTERNALS__?.invoke(`plugin:window|${action}`, { label: 'overlay' });
}
