import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JSDOM } from "jsdom";
import { createServer } from "vite";
import React, { act } from "react";
import { createRoot } from "react-dom/client";

const { window } = new JSDOM("<!doctype html><div id='app'></div>", { pretendToBeVisual: true });
for (const key of ["window", "document", "navigator", "HTMLElement", "HTMLDialogElement", "Element", "SVGElement"]) {
  Object.defineProperty(globalThis, key, { configurable: true, value: key === "window" ? window : window[key] });
}
window.SVGSVGElement.prototype.createSVGRect = () => ({});
Object.defineProperty(window.HTMLElement.prototype, "clientWidth", {
  get() {
    if (this === window.document.documentElement) return window.innerWidth;
    return this.closest("dialog") ? Math.min(920, window.innerWidth - 24) - 34 : 158;
  },
});
Object.defineProperty(window.HTMLElement.prototype, "clientHeight", {
  get() { return this.closest("dialog") ? Math.floor(Math.min(window.innerHeight * 0.6, 560)) : 158; },
});
window.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
window.HTMLDialogElement.prototype.close = function () { this.open = false; };
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let intersection;
globalThis.IntersectionObserver = class {
  constructor(callback) { intersection = callback; }
  observe() {}
  disconnect() {}
};
const line = [[35.7, 139.7], [34, 138], [35.8, 139.8]];
const seen = [];
globalThis.fetch = async (url, opts) => {
  seen.push([url, JSON.parse(opts.body)]);
  return Response.json({ paths: [line, line, line], total_distance_km: 45.3, total_duration_min: 52, total_toll_yen: 1400 });
};
const server = await createServer({ server: { middlewareMode: true }, configFile: false });
const root = createRoot(document.getElementById("app"));
const tick = () => act(() => new Promise((resolve) => setTimeout(resolve, 100)));
try {
  const { default: Card } = await server.ssrLoadModule("/src/components/layout/pattern_card/PatternCard.tsx");
  const pattern = { detail_token: "route-test-token", entry: "入口IC", exit: "出口IC",
    entry_lat: 35.7, entry_lng: 139.7, exit_lat: 35.8, exit_lng: 139.8,
    approach: { distance_km: 5 }, highway: { distance_km: 35, toll_yen: 1400 }, departure: { distance_km: 5 },
    total_distance_km: 45, total_duration_min: 50, total_toll_yen: 1400 };
  const render = (pattern, origin = { lat: 35.5, lng: 139.4 }, destination = { lat: 36.5, lng: 140.3 }) => act(() => root.render(React.createElement(Card, {
    pattern, origin, destination,
  })));
  await render(pattern);
  assert.equal(document.querySelectorAll(".leaflet-container").length, 0);
  await act(() => intersection([{ isIntersecting: true }]));
  await tick();
  assert.equal(seen.length, 0);
  const frame = document.querySelector(".hp-minimap-frame");
  const stats = document.querySelector(".pattern-stats");
  assert.equal(stats.children[2].querySelector(".stat-label").textContent, "概算所要時間");
  assert.equal(stats.children[3], frame.parentElement);
  function assertEndpointsVisible(frame) {
    for (const key of ["origin", "destination"]) {
      const pin = frame.querySelector(`.hp-map-pin-${key}`);
      assert.ok(pin, key);
      const location = /^M(-?\d+),(-?\d+)a/.exec(pin.getAttribute("d"));
      assert.ok(location, pin.outerHTML);
      const [, x, y] = location.map(Number);
      assert.ok(x >= 0 && x + 12 <= 158 && y - 6 >= 0 && y + 6 <= 158, `${key} is outside the map: ${x},${y}`);
    }
  }
  assert.equal(frame.querySelectorAll("svg path").length, 4, frame.outerHTML);
  assertEndpointsVisible(frame);
  assert.deepEqual([...frame.nextElementSibling.children].map((label) => label.textContent),
    ["出発", "入口IC", "出口IC", "到着"]);
  const endpointPaths = () => ["origin", "destination"].map((key) =>
    frame.querySelector(`.hp-map-pin-${key}`).getAttribute("d"));
  const initialEndpointPaths = endpointPaths();
  const trigger = frame.querySelector("button");
  await act(() => trigger.click());
  await tick();
  assert.deepEqual(seen, [["/api/highway-pick/route/detail/", { token: "route-test-token" }]]);
  assert.equal(document.querySelector("dialog").open, true);
  assert.equal(document.querySelectorAll("dialog svg path").length, 7);
  assert.ok(document.querySelector("dialog .hp-map-pin-origin"));
  assert.ok(document.querySelector("dialog .hp-map-pin-destination"));
  assert.ok(document.querySelector("dialog").textContent.includes("45.3 km"));
  await act(() => document.querySelector("dialog button").click());
  assert.equal(document.querySelector("dialog"), null);
  assert.equal(document.activeElement, trigger);
  assert.equal(frame.querySelectorAll("svg path").length, 7);
  assertEndpointsVisible(frame);
  assert.deepEqual(endpointPaths(), initialEndpointPaths, "detours must not zoom out the preview");
  await act(() => trigger.click());
  await tick();
  assert.equal(seen.length, 1);
  await act(() => document.querySelector("dialog").dispatchEvent(new window.Event("cancel", { cancelable: true })));
  assert.equal(document.querySelector("dialog"), null);
  await act(() => intersection([{ isIntersecting: false }]));
  assert.equal(frame.querySelectorAll(".leaflet-container").length, 0);
  await act(() => intersection([{ isIntersecting: true }]));
  await tick();
  assert.equal(frame.querySelectorAll("svg path").length, 7);
  assertEndpointsVisible(frame);
  assert.equal(seen.length, 1);
  // An older API can return IC coordinates without a detail token or geometry.
  const pinsOnly = { ...pattern, detail_token: null, map_paths: null };
  await render(pinsOnly);
  await act(() => intersection([{ isIntersecting: true }]));
  await tick();
  assert.equal(document.querySelectorAll(".hp-minimap-frame svg path").length, 4);
  assertEndpointsVisible(document.querySelector(".hp-minimap-frame"));
  await act(() => document.querySelector(".hp-minimap-trigger").click());
  await tick();
  assert.equal(document.querySelectorAll("dialog svg path").length, 4);
  assert.match(document.querySelector("dialog").textContent, /経路線は含まれていません/);
  assert.equal(seen.length, 1, "pins-only preview must not request route detail");
  await act(() => document.querySelector("dialog button").click());

  const legacy = JSON.parse(readFileSync(new URL("./fixtures/map-route.json", import.meta.url), "utf8")).pattern;
  await render(legacy);
  await tick();
  assert.equal(document.querySelectorAll(".hp-minimap-frame svg path").length, 7);
  assert.equal(seen.length, 1, "existing geometry must not request route detail");

  await render({ ...pinsOnly, entry_lat: null, exit_lat: null }, { lat: null, lng: null }, { lat: null, lng: null });
  assert.equal(document.querySelector(".hp-minimap-unavailable").textContent, "地図なし");
  console.log("PASS: deferred detail, pins-only response, legacy geometry, and missing map data");
} finally {
  await act(() => root.unmount());
  await server.close();
  window.close();
}
