# HighwayPick UI

Vike でトップページと更新履歴をプリレンダリングする React アプリです。公開パスは `/highway-pick/` です。

## 開発とビルド

```sh
npm ci
npm run dev
npm run build
npm run preview
```

GitHub 経由のデプロイでは、既存の設定どおり `npm run build` を実行し、`dist/` の中身を公開します。ビルドが Vike の静的ページを `dist/` 直下に配置するため、`dist/index.html` と `dist/updates/index.html` が生成されます。すでに `dist/client/` を公開している設定にも対応します。ソースをコミットし、生成された `dist/` はコミット不要です。

## ミニマップ

検索結果カードの所要時間の右に最大160px角のミニマップを表示します。出発地（青）と目的地（赤）が少ない余白で枠内に収まるよう、ミニマップの縮尺を自動で調整します。凡例には出発・入口IC・出口IC・到着を表示します。高速化版APIが詳細トークンを返す場合は、クリックしたルートだけ経路線を取得し、閉じたあとも一覧に残します。経路線がなくても、座標がある地点のピンを表示します。

API の接続先は同一オリジンの `/api/highway-pick/` です。別ホストにする場合はビルド前に `VITE_API_BASE_URL` を設定してください。
