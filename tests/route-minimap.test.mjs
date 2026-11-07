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
const line = [[35.7, 139.7], [35.8, 139.8]];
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
  const render = (pattern) => act(() => root.render(React.createElement(Card, {
    pattern, origin: { lat: 35.7, lng: 139.7 }, destination: { lat: 35.8, lng: 139.8 },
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
  const tileZoom = (element) => new URL(element.querySelector("img.leaflet-tile").src).pathname.split("/")[1];
  assert.equal(frame.querySelectorAll("svg path").length, 2, frame.outerHTML);
  const trigger = frame.querySelector("button");
  await act(() => trigger.click());
  await tick();
  assert.deepEqual(seen, [["/api/highway-pick/route/detail/", { token: "route-test-token" }]]);
  assert.equal(document.querySelector("dialog").open, true);
  assert.equal(document.querySelectorAll("dialog svg path").length, 5);
  assert.ok(document.querySelector("dialog").textContent.includes("45.3 km"));
  assert.equal(tileZoom(frame), tileZoom(document.querySelector("dialog")), "mini and modal start at the same zoom");
  await act(() => document.querySelector("dialog button").click());
  assert.equal(document.querySelector("dialog"), null);
  assert.equal(document.activeElement, trigger);
  assert.equal(frame.querySelectorAll("svg path").length, 5);
  await act(() => trigger.click());
  await tick();
  assert.equal(seen.length, 1);
  await act(() => document.querySelector("dialog").dispatchEvent(new window.Event("cancel", { cancelable: true })));
  assert.equal(document.querySelector("dialog"), null);
  await act(() => intersection([{ isIntersecting: false }]));
  assert.equal(frame.querySelectorAll(".leaflet-container").length, 0);
  await act(() => intersection([{ isIntersecting: true }]));
  await tick();
  assert.equal(frame.querySelectorAll("svg path").length, 5);
  assert.equal(seen.length, 1);
  // An older API can return IC coordinates without a detail token or geometry.
  const pinsOnly = { ...pattern, detail_token: null, map_paths: null };
  await render(pinsOnly);
  assert.match(document.querySelector(".hp-minimap-caption").textContent, /ICの位置のみ表示/);
  await act(() => intersection([{ isIntersecting: true }]));
  await tick();
  assert.equal(document.querySelectorAll(".hp-minimap-frame svg path").length, 2);
  await act(() => document.querySelector(".hp-minimap-trigger").click());
  await tick();
  assert.equal(document.querySelectorAll("dialog svg path").length, 2);
  assert.equal(tileZoom(document.querySelector(".hp-minimap-frame")), tileZoom(document.querySelector("dialog")),
    "pins-only previews and modal start at the same zoom");
  assert.match(document.querySelector("dialog").textContent, /経路線は含まれていません/);
  assert.equal(seen.length, 1, "pins-only preview must not request route detail");
  await act(() => document.querySelector("dialog button").click());

  const legacy = JSON.parse(readFileSync(new URL("./fixtures/map-route.json", import.meta.url), "utf8")).pattern;
  await render(legacy);
  await tick();
  assert.equal(document.querySelectorAll(".hp-minimap-frame svg path").length, 5);
  assert.equal(seen.length, 1, "existing geometry must not request route detail");

  await render({ ...pinsOnly, entry_lat: null, exit_lat: null });
  assert.equal(document.querySelector(".hp-minimap-unavailable").textContent, "地図なし");
  console.log("PASS: deferred detail, pins-only response, legacy geometry, and missing map data");
} finally {
  await act(() => root.unmount());
  await server.close();
  window.close();
}
