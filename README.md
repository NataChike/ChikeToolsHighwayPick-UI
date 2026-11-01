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
