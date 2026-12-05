# MetaTrader 5 — clone web

Réplica da interface do MetaTrader 5 Android (`net.metaquotes.metatrader5`, v500.6327),
construída a partir do APK decompilado (ícones vetoriais e fontes originais). Página
100% estática, sem backend. Instalável como app (PWA) no celular.

## Estrutura

```
mt5web/
  index.html      interface completa (HTML + CSS + JS em um único arquivo)
  manifest.json   manifest do PWA (nome, ícones, modo standalone)
  sw.js           service worker (cache do casco do app)
  icons/          ícones do app (192, 512, maskable, apple-touch, favicon)
  img/            ícones usados fora do canvas (logo, pendentes, cotações)
  fonts/          Roboto, Roboto Condensed e Avenir Condensed (extraídas do APK)
  vercel.json     cache e cabeçalhos para o deploy na Vercel
  servir.cmd      servidor local para testar no Windows
```

Tudo que é desenhado no gráfico (grade, velas, eixos, símbolos do cabeçalho) é gerado
em `<canvas>` pelo próprio `index.html`; os ícones vetoriais do APK estão embutidos como
`mask-image` (data URI).

## Rodar local

Duplo clique em `servir.cmd` (abre `http://127.0.0.1:8765`), ou:

```
python -m http.server 8765 --bind 127.0.0.1
```

## App Android (ícone na tela inicial)

O app é um invólucro WebView (Java, sem Gradle) que abre a página publicada em tela
cheia, com o ícone original do MetaTrader:

- Fonte: `D:\mt5app` (`MainActivity.java`, `AndroidManifest.xml`, `res/`, `build.ps1`)
- APK assinado: `D:\mt5app\mt5web.apk`
- URL aberta: `https://mt5-web-zeta.vercel.app/?app=1` (o `app=1` faz o layout
  preencher a tela, sem a moldura de celular do preview de desktop)
- Instalar: `adb install -r mt5web.apk`

Rebuild (JDK 17 + Android SDK build-tools 34):

```
powershell -File D:\mt5app\build.ps1
```

## Instalar no celular como PWA (navegador com suporte a PWA)

1. Abra a URL publicada no Chrome do celular.
2. Menu → **Instalar aplicativo** (ou *Adicionar à tela inicial*).
3. O ícone entra na tela inicial e o app abre em tela cheia, sem barra de endereço.

Os ícones foram gerados a partir do launcher original do APK
(`res/mipmap-xxxhdpi/ic_launcher_foreground.png`): 192, 512 e 512 *maskable*,
além de `apple-touch-icon` 180 e favicon 32.

## Publicar

Estático puro — enviar `index.html`, `manifest.json`, `sw.js`, `icons/`, `img/` e `fonts/`.

- **HTTPS é obrigatório** para o service worker e a instalação; os preços em tempo real
  usam WebSocket (`wss://`) e também exigem HTTPS.
- MIME types: `.ttf` → `font/ttf`, `.svg` → `image/svg+xml`, `.json` → `application/json`.
- Não há build, dependências, npm nem etapa de compilação.

Na Vercel: importar o repositório e publicar — `vercel.json` já cuida do cache dos
`fonts/` e `icons/` e do `no-cache` no `sw.js`.

## Dados

- Cotações em tempo real: WebSocket público da Binance (`bookTicker` + `ticker`),
  com *watchdog* e queda automática para REST (`/api/v3/ticker/price`) se o WebSocket
  ficar mudo por mais de 6 s.
- Candles: `GET /api/v3/klines` (60 candles) + stream `@kline_<intervalo>`.
- Ouro (XAUUSD) e prata saem do par spot com ajuste `GOLD_OFF`; os demais símbolos
  são mapeados em `SYMS`.

## Telas

`Cotações`, `Gráficos`, `Negociação`, `Histórico`, `Mensagens`, além do menu lateral,
sheets de depósito/saque, detalhes de posição e modais.
