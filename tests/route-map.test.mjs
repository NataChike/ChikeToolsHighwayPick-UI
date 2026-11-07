import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/map-route.json', import.meta.url)));
const source = readFileSync(new URL('../src/components/route_map/route-geometry.ts', import.meta.url), 'utf8');
const { decodePolyline6, mapRouteSegments, hasRouteGeometry } = await import(
  'data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(source)).toString('base64'));

test('Python API encoded routes decode to the same lat/lng path, including curves', () => {
  const paths = mapRouteSegments(fixture.pattern);
  assert.equal(paths.length, 3);
  assert.equal(new Set(paths.map(x => x.color)).size, 3);
  assert.deepEqual(paths.map(x => x.points), fixture.points);
  assert.ok(paths[0].points.length > 2);
});
test('standard precision-six path with negative longitude decodes', () => {
  assert.deepEqual(decodePolyline6('_izlhA~rlgdF_{geC~ywl@_kwzCn`{nI'),
    [[38.5, -120.2], [40.7, -120.95], [43.252, -126.453]]);
});
test('missing, truncated, malformed, single-point or oversized geometry is rejected', () => {
  for (const value of ['', '_', '??', '!!!!', '~~~~~~~?', '?'.repeat(2_000_001)]) {
    assert.throws(() => decodePolyline6(value));
  }
});
test('missing segment shapes do not invent a straight route between endpoints', () => {
  assert.equal(hasRouteGeometry(fixture.pattern), true);
  const old = { ...fixture.pattern, approach: { distance_km: 1, duration_min: 1, toll_yen: null } };
  assert.equal(hasRouteGeometry(old), false);
  assert.throws(() => mapRouteSegments(old));
});

test('lazy Leaflet map, modal controls, focus return, repeated open and cleanup work in DOM', async () => {
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
    url: 'http://localhost/highway-pick/', pretendToBeVisual: true,
  });
  const saved = new Map();
  const globals = { window: dom.window, document: dom.window.document, navigator: dom.window.navigator,
    HTMLElement: dom.window.HTMLElement, Element: dom.window.Element, SVGElement: dom.window.SVGElement,
    HTMLDivElement: dom.window.HTMLDivElement, HTMLDialogElement: dom.window.HTMLDialogElement,
    getComputedStyle: dom.window.getComputedStyle.bind(dom.window),
    requestAnimationFrame: dom.window.requestAnimationFrame.bind(dom.window),
    cancelAnimationFrame: dom.window.cancelAnimationFrame.bind(dom.window),
    IS_REACT_ACT_ENVIRONMENT: true };
  for (const [key, value] of Object.entries(globals)) {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  class Observer {
    static active = new Set();
    constructor(callback) { this.callback = callback; Observer.active.add(this); }
    observe(element) { this.element = element; }
    disconnect() { Observer.active.delete(this); }
    emit(visible) { this.callback([{ target: this.element, isIntersecting: visible }]); }
  }
  class Resize { observe() {} disconnect() {} }
  for (const [key, value] of [['IntersectionObserver', Observer], ['ResizeObserver', Resize]]) {
    saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key));
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true });
  }
  for (const [key, value] of [['clientWidth', 640], ['clientHeight', 320], ['offsetWidth', 640], ['offsetHeight', 320]]) {
    Object.defineProperty(dom.window.HTMLElement.prototype, key, { get: () => value, configurable: true });
  }
  dom.window.HTMLCanvasElement.prototype.getContext = function () {
    return new Proxy({ canvas: this }, { get: (target, key) => target[key] ?? (() => {}) });
  };
  dom.window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  dom.window.HTMLDialogElement.prototype.close = function () { this.open = false; };
  const React = await import('react');
  const { createRoot } = await import('react-dom/client');
  const { createServer } = await import('vite');
  const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
  const root = createRoot(dom.window.document.getElementById('root'));
  const { act } = React;
  async function until(condition) {
    for (let i = 0; i < 50 && !condition(); i++) await act(() => new Promise(resolve => setTimeout(resolve, 20)));
    assert.ok(condition(), dom.window.document.body.textContent);
  }
  try {
    const { default: MapPreview } = await vite.ssrLoadModule('/src/components/route_map/PatternRouteMap.tsx');
    const maliciousName = '<img src=x onerror=alert(1)>';
    const pattern = { ...fixture.pattern, entry: maliciousName };
    await act(async () => root.render(React.createElement(React.StrictMode, null,
      React.createElement(MapPreview, { pattern }))));
    const doc = dom.window.document;
    assert.equal(doc.querySelectorAll('.leaflet-container').length, 0);
    assert.equal(doc.querySelectorAll('button.route-mini-map-open').length, 1);
    await act(async () => { for (const observer of Observer.active) observer.emit(true); });
    await until(() => doc.querySelectorAll('.leaflet-container').length === 1 && !doc.querySelector('.route-map-message'));
    assert.match(doc.querySelector('.leaflet-control-attribution').textContent, /OpenStreetMap/);
    const tile = doc.querySelector('img.leaflet-tile');
    assert.ok(tile);
    await act(async () => tile.dispatchEvent(new dom.window.Event('error')));
    assert.match(doc.querySelector('.route-map-tile-warning').textContent, /経路線は表示/);
    assert.ok(doc.querySelector('canvas.leaflet-zoom-animated'));

    const button = doc.querySelector('button.route-mini-map-open');
    assert.match(button.getAttribute('aria-label'), /のルート地図を拡大/);
    for (const closeMethod of ['button', 'escape', 'backdrop']) {
      button.focus();
      await act(async () => button.click());
      await until(() => doc.querySelectorAll('dialog[open] .leaflet-container').length === 1);
      assert.equal(doc.querySelectorAll('.leaflet-container').length, 2);
      assert.equal(doc.body.style.overflow, 'hidden');
      assert.match(doc.querySelector('dialog h2').textContent, /<img src=x onerror=alert\(1\)>/);
      assert.equal(doc.querySelectorAll('dialog h2 img').length, 0);
      assert.ok(doc.querySelector('dialog .leaflet-control-zoom-in'));
      const modal = doc.querySelector('dialog');
      await act(async () => {
        if (closeMethod === 'button') modal.querySelector('button[aria-label="ルート地図を閉じる"]').click();
        if (closeMethod === 'escape') modal.dispatchEvent(new dom.window.Event('cancel', { cancelable: true }));
        if (closeMethod === 'backdrop') modal.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true }));
      });
      assert.equal(doc.querySelector('dialog'), null);
      assert.equal(doc.querySelectorAll('.leaflet-container').length, 1);
      assert.equal(doc.body.style.overflow, '');
      assert.equal(doc.activeElement, button);
    }
    // Going off-screen destroys the mini-map; revisiting initializes it safely.
    await act(async () => { for (const observer of Observer.active) observer.emit(false); });
    assert.equal(doc.querySelectorAll('.leaflet-container').length, 0);
    await act(async () => { for (const observer of Observer.active) observer.emit(true); });
    await until(() => doc.querySelectorAll('.leaflet-container').length === 1 && !doc.querySelector('.route-map-message'));
    const old = { ...fixture.pattern, approach: { distance_km: 1, duration_min: 1, toll_yen: null } };
    await act(async () => root.render(React.createElement(MapPreview, { pattern: old })));
    assert.equal(doc.querySelectorAll('.leaflet-container').length, 0);
    assert.equal(doc.querySelectorAll('.route-mini-map-open').length, 0);
    assert.match(doc.body.textContent, /APIを更新して再検索/);
  } finally {
    await act(async () => root.unmount());
    await vite.close();
    dom.window.close();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else delete globalThis[key];
    }
  }
});
