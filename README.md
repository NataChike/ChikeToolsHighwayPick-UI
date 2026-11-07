# HighwayPick UI

Vite + React project with Vike static prerendering. The application is deployed under `/highway-pick/`.

## Commands

```sh
npm install
npm run dev
npm run build
npm run preview
```

The production build writes static pages and assets to `dist/client/`. The top page is `dist/client/index.html`; the update history is `dist/client/updates/index.html`. Deploy the contents of `dist/client/` at the `/highway-pick/` URL prefix.

Vike page files live in `pages/`. `pages/+Layout.tsx` wraps both pages with the shared site layout. The existing tool UI and route search logic remain under `src/`.

## ミニマップの反映

このZIPにはソースと、生成済みの `dist/client/` が含まれています。
既存の公開先 `/highway-pick/` に `dist/client/` **の中身**を配置してください。
`index.html`、`updates/`、`assets/`、`image/`、`*.pageContext.json` を同じビルドのものとして公開します。
ソースや `dist/server/` の公開は不要です。

ミニマップで経路線をクリック取得するには、先に API 側へ前回の
`highway-pick-route-preview-update.zip` の高速化版を適用しておいてください。
地図の詳細取得には既存の `/api/highway-pick/route/detail/` を使います。
従来の経路形状付きレスポンスにも引き続き対応します。

ソースから再生成する場合は、プロジェクト直下で `npm ci`、`npm run build` を実行します。
API の接続先は添付版と同じ公開サイトの `/api/highway-pick/` です。
別のAPIホストに変更する場合は、ビルド前に `VITE_API_BASE_URL` を設定してください。

API が経路詳細トークンや経路線を返さない場合でも、IC の座標があればミニマップを表示します。
この場合は地図を拡大できますが、表示は IC の位置のみです。
