# 施設名・住所が見つからない場合の画面表示

## 変更内容

- `src/api/route-response.ts` を追加し、APIエラーのJSON `detail` が文字列ならそのままエラー表示へ渡すよう整理。
- `src/api/route-api.ts` から上記処理を利用。既存 `Home.tsx` のエラー欄へ `Error.message` を表示する仕組みを維持。
- APIの計算上限300秒に合わせ、画面の待機上限を90秒から330秒へ延長。本文受信までタイマーを維持し、終了時に解除。
- JSONでない502、入力検証の配列形式、通信エラー、タイムアウトも読みやすいメッセージにする。
- 依存関係、package.json、package-lock.json、フォーム、画面構成、API URL設定は変更なし。

添付された元ソースにも `detail` を表示する処理はすでにありました。公開サイトでHTTPコードだけが表示される場合、古いビルド・ブラウザーキャッシュ・JSONでないプロキシ応答の可能性があります。APIから返るJSON本文と、公開サイトに配備されたファイルの両方を確認してください。

## 指定の文言

バックエンドのABR→Nominatim対応版が検索失敗時に以下のJSONを返すと、その `detail` を赤いエラー欄に表示します。

```json
{"detail":"施設名、住所がヒットしませんでした。住所の番地を無くすなどして、より抽象的なキーワードで再度検索してみてください。"}
```

画面側だけで、実際の通信障害やOSRMの不具合を「施設名がヒットしなかった」と置き換えることはしません。APIがJSONのメッセージを返していない場合は、HTTPコードに応じた汎用エラーになります。

API側では最新版の `deploy_geocoding_update.sh` を適用し、Nominatimが稼働している必要があります。OSRMの地図を再構築する必要はありません。

## 反映

### 既存のビルド・公開手順を使う場合（推奨）

既存のフロントエンドプロジェクトをバックアップし、次の2ファイルを反映します。

- `src/api/route-api.ts`
- `src/api/route-response.ts`（追加）

既存の `.env` / `.env.production` / `VITE_API_BASE_URL`、`vite.config.ts`、公開先の設定は保持してください。

既に依存関係が入っている環境なら、そのプロジェクトで実行します。

```bash
npm run build
```

新規に依存関係を入れる場合、このZIPに含まれる既存ロックファイルではnpm 11の通常 `npm ci` が一部peer依存関係の不足で失敗しました。今回の検証では次でインストールし、依存ファイルを変更せずビルドできました。

```bash
PUPPETEER_SKIP_DOWNLOAD=1 npm ci --legacy-peer-deps --ignore-scripts --no-audit --no-fund
npm run build
```

Linux / WSL向けコマンドです。ローカル検証環境はNode.js 24.22.1、npm 11.9.0です。

生成された `dist/` 一式を、現在の `/highway-pick/` の公開先へ従来の方法で反映してください。既存HTMLとassetsの組を揃えて配備し、ブラウザーを強制再読み込みしてください。サーバーの公開先パスはZIPから特定できないため、推測した上書きコマンドは含めていません。

### 同梱のビルド済みdistを使う場合

`dist/` も同梱しています。これは `base=/highway-pick/`、APIは同一オリジンの `/api/highway-pick/route/` を使う設定です。公開サイトが別APIドメインの `VITE_API_BASE_URL` を使っている場合は、同梱distを直接使わず、既存環境設定で再ビルドしてください。

## 反映後の確認

1. APIから検索失敗時に指定の `detail` が返ることを確認。
2. 画面で存在しない施設名を検索し、赤いエラー欄に指定文言が表示されることを確認。
3. 東京駅→宇都宮駅など、Nominatimに登録された施設名の検索を確認。
4. 表示が古いままなら、開発者ツールのNetworkで検索APIのResponse本文とロードされたJSファイルを確認。

NginxなどがHTMLの502/504を返している場合、この画面更新だけではAPIのJSON本文を取り戻せません。プロキシとAPIのログを確認してください。

## 検証

- `node --test tests/route-api.test.mjs`：12件成功。指定文言をHTTP 422/503/502でそのまま渡すこと、429、検証配列、HTMLの502、正常応答、不正JSON、通信エラー、タイムアウトとタイマー解除を確認。
- `npm run build`：TypeScriptチェック・Vite本番ビルド成功。
- 変更したAPIファイルのESLint：成功。
- 全体の `npm run lint`：既存 `PatternFilters.tsx` の `DEFAULT_FILTERS` exportに関するFast Refreshルール違反が1件残っています。このファイルは今回変更していません。
- `tests/route-error.browser.mjs`：実画面の確認用。ローカル環境ではChromeが起動時に終了したため、ブラウザー表示テストは未実施です。12件のテストは実際のTypeScriptコードをNode.jsで実行しています。
- 公開サーバーへの反映は未実施です。

ブラウザーテストを実行する場合は、別ターミナルで `npm run preview -- --host 127.0.0.1 --port 4173` を起動し、Chromeが利用できる環境で `node tests/route-error.browser.mjs` を実行してください。
