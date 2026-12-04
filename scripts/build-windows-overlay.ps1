# Purah Pad — Build Script para Overlay Nativo Windows 11 (Tauri v2 + Rust + WebView2)
# Pré-requisitos no Windows 11 x64:
#   1. Node.js 22.12+ (https://nodejs.org) e Bun (https://bun.sh)
#   2. Rust toolchain MSVC (https://rustup.rs) + Visual Studio Build Tools (Desktop C++)
#   3. Tauri CLI v2: cargo install tauri-cli --version "^2.0.0"

$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

Write-Host "[1/3] Instalando dependências frontend..." -ForegroundColor Cyan
bun install --frozen-lockfile
if ($LASTEXITCODE -ne 0) { throw "Falha ao instalar as dependências do frontend." }

Write-Host "[2/3] Compilando frontend otimizado (Vite + Tiled Map Pyramid)..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { throw "Falha ao compilar o frontend." }

Write-Host "[3/3] Compilando executável nativo Windows 11 (Tauri v2 x64)..." -ForegroundColor Cyan
cargo tauri build --target x86_64-pc-windows-msvc
if ($LASTEXITCODE -ne 0) { throw "Falha na compilação do overlay Windows." }

Write-Host ""
Write-Host "Build concluído! Executável e instalador disponíveis em:" -ForegroundColor Green
Write-Host "  src-tauri/target/x86_64-pc-windows-msvc/release/purah-pad-totk-overlay.exe"
Write-Host "  src-tauri/target/x86_64-pc-windows-msvc/release/bundle/nsis/"
