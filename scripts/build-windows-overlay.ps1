# Purah Pad — Build Script para Overlay Nativo Windows 11 (Tauri v2 + Rust + WebView2)
# Pré-requisitos no Windows 11 x64:
#   1. Node.js 20+ (https://nodejs.org)
#   2. Rust toolchain MSVC (https://rustup.rs) + Visual Studio Build Tools (Desktop C++)
#   3. Tauri CLI v2: cargo install tauri-cli --version "^2.0.0"

$ErrorActionPreference = "Stop"

Write-Host "[1/3] Instalando dependências frontend..." -ForegroundColor Cyan
npm install

Write-Host "[2/3] Compilando frontend otimizado (Vite + Tiled Map Pyramid)..." -ForegroundColor Cyan
npm run build

Write-Host "[3/3] Compilando executável nativo Windows 11 (Tauri v2 x64)..." -ForegroundColor Cyan
cargo tauri build --target x86_64-pc-windows-msvc

Write-Host ""
Write-Host "Build concluído! Executável e instalador disponíveis em:" -ForegroundColor Green
Write-Host "  src-tauri/target/x86_64-pc-windows-msvc/release/purah-pad-totk-overlay.exe"
Write-Host "  src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/"
