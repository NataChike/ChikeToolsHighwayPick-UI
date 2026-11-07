# HighwayPick UI

Vike でトップページと更新履歴をプリレンダリングする React アプリです。公開パスは `/highway-pick/` です。

## 開発とビルド

```sh
npm ci
npm run dev
npm run build
npm run preview
```

GitHub 経由のデプロイでは `npm run build` を実行し、`dist/` の中身を公開します。ビルド開始時に古い `dist/` を削除してから Vike で静的ページを生成し、生成結果を `dist/` 直下にもコピーします。公開用 HTML は `dist/index.html` と `dist/updates/index.html`、Vike の元出力は `dist/client/` にあります。ソースをコミットし、生成された `dist/` はコミット不要です。

## ミニマップ

入口・出口のIC座標があれば、検索結果カードにミニマップを表示します。高速化版APIが詳細トークンを返す場合は、クリックしたルートだけ経路線を取得し、閉じたあとも一覧に残します。経路データがなければICの位置を表示します。

API の接続先は同一オリジンの `/api/highway-pick/` です。別ホストにする場合はビルド前に `VITE_API_BASE_URL` を設定してください。
