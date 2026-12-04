# Overlay TOTK

Companheiro de exploração para *Tears of the Kingdom*, com versão web/PWA e overlay Tauri no Windows.

## Mapa e equipamento

- Abra **Filtros de Hyrule → Baús do tesouro** para incluir baús comuns, de armas, de armaduras, de esquemas e de outros coletáveis. A opção **Só baús** separa os tesouros dos pontos de obtenção soltos.
- Busque em português ou inglês ou digite as coordenadas. A busca rápida abre a camada e o ponto escolhido. As fichas usam o marcador associado quando há correspondência e identificam as coordenadas aproximadas do guia.
- Marque **Baú coletado** para guardar a descoberta no perfil ativo. O filtro **Ocultar feitos** exclui os baús marcados. Pinos com altitude desconhecida exibem somente X e Y.
- O conjunto externo acrescenta 3.374 localizações deduplicadas, incluindo 1.286 baús, 82 deles de armaduras, e 2.088 ocorrências de armas, arcos, escudos e pedestais espectrais. O ponto espectral indica a categoria possível da arma. A região exibida para registros importados é estimada a partir da posição no mapa.

## Desenvolvimento

Com Bun e Node.js 22.12+:

```sh
bun install --frozen-lockfile
npm run dev
npm run lint
npm test
npm run build
```

## Windows 11

Instale Rust com o toolchain MSVC, Visual Studio Build Tools com suporte C++ e a Tauri CLI v2. Rode `scripts/build-windows-overlay.ps1` no PowerShell. O executável e os instaladores ficam em `src-tauri/target/x86_64-pc-windows-msvc/release/`.

Os atalhos nativos padrão são **F9** para mostrar ou ocultar, **Alt+T** para passagem de cliques, **Ctrl+Shift+K** para busca global e **Alt+M** para o minimapa. Os estilos de janela, acoplamento ao emulador e atalhos globais requerem validação no Windows. No navegador, **Ctrl+K** abre a busca da página.

## Dados

As localizações importadas usam a exportação pública de marcadores do Zelda Central. Para atualizar, salve o JSON de marcadores localmente e rode `python scripts/import-equipment-map.py /caminho/markers.json`. A ficha do Escudo Hyliano recebe coordenadas e instruções específicas das Docas do Castelo. [Zelda Central · mapa](https://zeldacentral.com/games/tears-of-the-kingdom/map/) · [Zelda Wiki · Docas](https://zeldawiki.wiki/wiki/Docks)
