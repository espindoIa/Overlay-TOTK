# Arquitetura do Overlay Windows 11 — Purah Pad (Tears of the Kingdom)

## 1. Visão Geral Técnica
- **Shell Nativo (Windows 11 x64)**: Tauri v2 (`src-tauri/src/main.rs`) utilizando WebView2 nativo (baixo consumo de RAM/VRAM em comparação ao Electron), janela transparente (`transparent: true`), sem bordas (`decorations: false`) e sempre no topo (`alwaysOnTop: true`).
- **Click-Through Real**: alternância instantânea via `window.set_ignore_cursor_events(enabled)` (`WS_EX_TRANSPARENT` no Win32) com atalho global `Alt+T`, permitindo clicar e jogar normalmente no Ryujinx/Yuzu enquanto o HUD permanece visível.
- **Detecção Automática de Emulador (Win32)**: `src-tauri/src/emulator_tracker.rs` utiliza `EnumWindows` + `DwmGetWindowAttribute(DWMWA_EXTENDED_FRAME_BOUNDS)` para detectar automaticamente janelas de **Ryujinx, Yuzu, Sudachi, Suyu, Torzu, Citron e Eden**, acoplando o overlay sobre as dimensões exatas do jogo (incluindo monitores ultrawide 2560×1080 e escalas DPI).
- **Tela Cheia Exclusiva (FSE) vs. Janela sem Bordas**: no Windows 11, sobreposições sem injeção invasiva de DLL/Vulkan/DXGI requerem que o emulador rode em **Borderless Fullscreen** (Tela Cheia sem Bordas) ou modo Janela. Emuladores modernos (Ryujinx e Yuzu/derivados) já operam nativamente com desempenho equivalente em Borderless Fullscreen com Flip Model do DXGI/Vulkan no Windows 11.

## 2. Banco de Dados SQLite & Motor de Mapa em Tiles (Tiled Rendering)
- **Esquema Relacional (`src-tauri/schema.sql` & `src-tauri/src/database.rs`)**:
  - Tabelas normalizadas para `profiles`, `pois`, `poi_progress`, `armor_progress`, `inventory`, `routes`, `route_waypoints` e `overlay_preferences`.
  - Índice espacial composto `idx_pois_layer_spatial (layer, x, y)` para consultas instantâneas de viewport (bounding box).
- **Motor Cartográfico em Pirâmide de Tiles (`src/utils/tiledMapEngine.ts`)**:
  - 3 camadas independentes (`sky`, `surface`, `depths`) pré-fatiadas em 3 níveis de detalhe (`z=0` 1×1, `z=1` 2×2, `z=2` 4×4 = 2000×1600px, tiles de 500×400px em `/public/assets/tiles/`).
  - **Frustum Culling**: carrega e desenha exclusivamente os tiles que intersectam o viewport atual.
  - **Cache LRU Limitado (`TileLruCache`, capacidade 48)**: limita estritamente o consumo de RAM/VRAM durante longas sessões de jogo, mantendo o tile `z=0` como base instantânea sem piscadas durante o zoom.

## 3. Atalhos Globais Padrão (Tauri Windows 11)
| Atalho | Ação |
| --- | --- |
| `F9` | Mostrar / Ocultar o overlay sem Alt+Tab |
| `Alt + T` | Alternar modo Click-Through (jogo ↔ overlay) |
| `Ctrl + Shift + K` (ou `Ctrl + K` focado) | Abrir Consulta Rápida com retorno imediato |
| `Alt + M` | Alternar Mapa Dedicado / Minimapa |

## 4. Transparência sobre Testes e Limitações
- **Testado neste ambiente**: interface React + Canvas 2D Tiled Map Engine, cálculos reais de Culinária/Fusão/Armaduras/Progressão, persistência `localStorage` e backup JSON, auditoria de cobertura da base (152 Santuários + 120 Raízes de Luz espelhadas + 15 Torres + 5 Templos + 4 Grandes Fadas + enciclopédias) e testes automatizados (`node:test`) + Playwright.
- **Requer execução local no Windows 11**: compilação do binário `.exe` (`scripts/build-windows-overlay.ps1`) e validação real de FPS/frametime sobre Ryujinx/Yuzu em hardware RTX 5070 + monitor 2560×1080.
