import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { createServer } from "vite";
import React, { act } from "react";
import { createRoot } from "react-dom/client";

const { window } = new JSDOM("<!doctype html><div id='app'></div>", { pretendToBeVisual: true });
for (const key of ["window", "document", "navigator", "HTMLElement", "HTMLDialogElement", "Element", "SVGElement"]) {
  Object.defineProperty(globalThis, key, { configurable: true, value: key === "window" ? window : window[key] });
}
window.SVGSVGElement.prototype.createSVGRect = () => ({});
Object.defineProperty(window.HTMLElement.prototype, "clientWidth", { get: () => 400 });
Object.defineProperty(window.HTMLElement.prototype, "clientHeight", { get: () => 145 });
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
  await act(() => root.render(React.createElement(Card, { pattern, origin: { lat: 35.7, lng: 139.7 }, destination: { lat: 35.8, lng: 139.8 } })));
  assert.equal(document.querySelectorAll(".leaflet-container").length, 0);
  await act(() => intersection([{ isIntersecting: true }]));
  await tick();
  assert.equal(seen.length, 0);
  const frame = document.querySelector(".hp-minimap-frame");
  assert.equal(frame.querySelectorAll("svg path").length, 2, frame.outerHTML);
  const trigger = frame.querySelector("button");
  await act(() => trigger.click());
  await tick();
  assert.deepEqual(seen, [["/api/highway-pick/route/detail/", { token: "route-test-token" }]]);
  assert.equal(document.querySelector("dialog").open, true);
  assert.equal(document.querySelectorAll("dialog svg path").length, 5);
  assert.ok(document.querySelector("dialog").textContent.includes("45.3 km"));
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
  console.log("PASS: viewport pins, click-only detail, modal, persistent lines, cached reopening, offscreen cleanup");
} finally {
  await act(() => root.unmount());
  await server.close();
  window.close();
}
