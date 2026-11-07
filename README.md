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

入口・出口のIC座標があれば、検索結果カードの所要時間の右に最大160px角のミニマップを表示します。縮尺は拡大地図の初期表示に合わせ、ミニマップでは経路付近を切り出します。高速化版APIが詳細トークンを返す場合は、クリックしたルートだけ経路線を取得し、閉じたあとも一覧に残します。経路データがなければICの位置を表示します。

API の接続先は同一オリジンの `/api/highway-pick/` です。別ホストにする場合はビルド前に `VITE_API_BASE_URL` を設定してください。
