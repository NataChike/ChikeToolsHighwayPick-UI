import { useEffect, useRef, useState } from "react";
import type * as Leaflet from "leaflet";
import type { CoursePattern } from "../../types/courcePattern";
import { mapRouteSegments } from "./route-geometry";
import "leaflet/dist/leaflet.css";
import "./RouteMap.css";

const TILE_URL = import.meta.env.VITE_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TILE_ATTRIBUTION = import.meta.env.VITE_MAP_ATTRIBUTION ||
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';
const requestedMaxZoom = Number(import.meta.env.VITE_MAP_MAX_ZOOM || 19);
const MAX_ZOOM = Number.isInteger(requestedMaxZoom) && requestedMaxZoom >= 1 && requestedMaxZoom <= 22
  ? requestedMaxZoom : 19;

type Props = { pattern: CoursePattern; interactive?: boolean };

export default function RouteMapCanvas({ pattern, interactive = false }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState("地図を読み込み中…");
  const [tileError, setTileError] = useState(false);
  useEffect(() => {
    const element = host.current;
    if (!element) return;
    let cancelled = false;
    let map: Leaflet.Map | undefined;
    let resize: ResizeObserver | undefined;
    let frame = 0;
    async function initialize() {
      try {
        // Leaflet touches window/document at module initialization; load only in the browser.
        const L = await import("leaflet");
        if (cancelled || !element) return;
        setTileError(false);
        const segments = mapRouteSegments(pattern);
        map = L.map(element, { zoomControl: interactive, dragging: interactive,
          scrollWheelZoom: interactive, doubleClickZoom: interactive, touchZoom: interactive,
          boxZoom: interactive, keyboard: interactive, preferCanvas: true,
          zoomAnimation: false, fadeAnimation: false, markerZoomAnimation: false,
          maxZoom: MAX_ZOOM });
        map.attributionControl.setPrefix(false);
        const tiles = L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: MAX_ZOOM,
          referrerPolicy: "strict-origin-when-cross-origin", keepBuffer: 1, updateWhenIdle: true });
        tiles.on("tileerror", () => { if (!cancelled) setTileError(true); });
        tiles.addTo(map);
        for (const segment of segments) {
          L.polyline(segment.points, { color: "#ffffff", weight: interactive ? 8 : 6, opacity: 0.95,
            interactive: false }).addTo(map);
          L.polyline(segment.points, { color: segment.color, weight: interactive ? 5 : 4,
            opacity: 1, interactive: false }).addTo(map);
        }
        const start = segments[0].points[0];
        const entry = segments[1].points[0];
        const exit = segments[1].points.at(-1)!;
        const end = segments[2].points.at(-1)!;
        for (const [point, label, color] of [
          [start, "出発", "#1565a7"], [entry, `入口：${pattern.entry}`, "#8b3eb2"],
          [exit, `出口：${pattern.exit}`, "#8b3eb2"], [end, "到着", "#bb570b"],
        ] as const) {
          const marker = L.circleMarker(point, { radius: interactive ? 6 : 4, color: "#ffffff",
            weight: 2, fillColor: color, fillOpacity: 1, interactive }).addTo(map);
          if (interactive) {
            const text = document.createElement("span");
            text.textContent = label; // Treat IC names as text, never HTML.
            marker.bindTooltip(text, { direction: "top" });
          }
        }
        const bounds = L.latLngBounds(segments.flatMap((segment) => segment.points));
        const fit = () => {
          if (cancelled || !map) return;
          map.invalidateSize({ animate: false, pan: false });
          map.fitBounds(bounds, { padding: interactive ? [28, 28] : [18, 18],
            maxZoom: Math.min(interactive ? 16 : 14, MAX_ZOOM), animate: false });
        };
        fit();
        frame = requestAnimationFrame(fit);
        if (typeof ResizeObserver !== "undefined") {
          resize = new ResizeObserver(fit);
          resize.observe(element);
        }
        setMessage("");
      } catch {
        if (!cancelled) {
          map?.remove();
          map = undefined;
          setMessage("地図を読み込めませんでした。再度開いてお試しください。");
        }
      }
    }
    void initialize();
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      resize?.disconnect();
      map?.remove();
    };
  }, [pattern, interactive]);

  return (
    <div className={`route-map-canvas ${interactive ? "is-interactive" : ""}`}>
      <div ref={host} className="route-map-host" aria-label="計算したルートの地図" />
      {message && <div className="route-map-message" role="status">{message}</div>}
      {tileError && !message && <div className="route-map-tile-warning" role="status">
        背景地図を読み込めませんでした。経路線は表示しています。
      </div>}
    </div>
  );
}
