import { useEffect, useMemo, useRef, useState } from "react";
import type { LatLngTuple, LayerGroup, Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { CoursePattern } from "../../../../types/courcePattern";
import { readRouteResponse } from "../../../../api/route-response";
import { decodePolyline6, ROUTE_SEGMENTS } from "../../../route_map/route-geometry";
import "./RouteMiniMap.css";

type Pattern = CoursePattern;
type Detail = { paths: unknown; total_distance_km?: number; total_duration_min?: number; total_toll_yen?: number };
type Pins = { entry: LatLngTuple | null; exit: LatLngTuple | null };
type Leaflet = typeof import("leaflet");
const tileUrl = import.meta.env.VITE_MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const attribution = import.meta.env.VITE_MAP_ATTRIBUTION || '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const requestedZoom = Number(import.meta.env.VITE_MAP_MAX_ZOOM);
const maxZoom = Number.isInteger(requestedZoom) && requestedZoom >= 1 && requestedZoom <= 22 ? requestedZoom : 19;
const mapPadding = 24;
const initialMaxZoom = Math.min(16, maxZoom);
const apiBase = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/$/, "");
const colors = ["#315da0", "#7049a1", "#315da0"];
const entryColor = "#08765a";
const exitColor = "#ad4b18";

function point(lat: unknown, lng: unknown): LatLngTuple | null {
  if (typeof lat !== "number" || typeof lng !== "number" ||
      !Number.isFinite(lat) || !Number.isFinite(lng) ||
      Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return null;
  return [lat, lng];
}

function routePaths(input: unknown): LatLngTuple[][] {
  if (!Array.isArray(input)) return [];
  const paths = input.map((line: unknown) => {
    if (!Array.isArray(line)) return [];
    const coordinates = line.map((pair: unknown) => Array.isArray(pair)
      ? (point(pair[0], pair[1]) ?? point(pair[1], pair[0]))
      : null);
    // Discard malformed segments rather than joining around a missing point.
    return coordinates.every((value): value is LatLngTuple => value !== null) ? coordinates : [];
  });
  return paths.some((line) => line.length > 1) ? paths : [];
}

function Canvas({ interactive, pins, paths }: { interactive: boolean; pins: Pins; paths: LatLngTuple[][] }) {
  const host = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<{ L: Leaflet; instance: LeafletMap; group: LayerGroup } | null>(null);
  const [failed, setFailed] = useState(false);
  const [tileFailed, setTileFailed] = useState(false);

  useEffect(() => {
    let disposed = false;
    let instance: LeafletMap | undefined;
    let observer: ResizeObserver | undefined;
    void import("leaflet").then((L) => {
      if (disposed || !host.current) return;
      instance = L.map(host.current, {
        zoomControl: interactive, dragging: interactive, scrollWheelZoom: interactive,
        touchZoom: interactive, doubleClickZoom: interactive, boxZoom: interactive,
        keyboard: interactive, maxZoom,
      });
      instance.attributionControl.setPrefix(false);
      L.tileLayer(tileUrl, { attribution, maxZoom, noWrap: true,
        referrerPolicy: "strict-origin-when-cross-origin", keepBuffer: 1, updateWhenIdle: true })
        .on("tileerror", () => { if (!disposed) setTileFailed(true); })
        .addTo(instance);
      const group = L.layerGroup().addTo(instance);
      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(() => instance?.invalidateSize({ pan: false }));
        observer.observe(host.current);
      }
      setMap({ L, instance, group });
    }).catch(() => {
      if (!disposed) setFailed(true);
    });
    return () => {
      disposed = true;
      observer?.disconnect();
      instance?.remove();
    };
  }, [interactive]);

  useEffect(() => {
    if (!map) return;
    const { L, instance, group } = map;
    const bounds = L.latLngBounds([]);
    group.clearLayers();
    paths.forEach((path, index) => {
      if (path.length < 2) return;
      const line = L.polyline(path, { color: colors[index] ?? colors[0], weight: interactive ? 5 : 4 });
      group.addLayer(line);
      bounds.extend(line.getBounds());
    });
    for (const [location, color] of [[pins.entry, entryColor], [pins.exit, exitColor]] as const) {
      if (!location) continue;
      group.addLayer(L.circleMarker(location, { radius: 6, weight: 2, color: "white", fillColor: color, fillOpacity: 1 }));
      bounds.extend(location);
    }
    if (!bounds.isValid()) return;

    function positionMap() {
      instance.invalidateSize({ pan: false });
      if (interactive) {
        instance.fitBounds(bounds, { padding: [mapPadding, mapPadding], maxZoom: initialMaxZoom, animate: false });
        return;
      }

      // Match the modal's scale rather than fitting a long route into the small square.
      const modalSize = L.point(
        Math.max(1, Math.min(920, document.documentElement.clientWidth - 24) - 34),
        Math.max(1, Math.min(window.innerHeight * 0.6, 560)),
      );
      const padding = instance.getSize().subtract(modalSize).add([mapPadding * 2, mapPadding * 2]);
      const zoom = Math.min(initialMaxZoom, instance.getBoundsZoom(bounds, false, padding));
      const focusPath = paths[1]?.length ? paths[1] : paths.find((path) => path.length > 0);
      // Keep a useful feature visible when the square crops the surrounding route.
      const center = focusPath?.[Math.floor(focusPath.length / 2)] ?? pins.entry ?? pins.exit ?? bounds.getCenter();
      instance.setView(center, zoom, { animate: false });
    }

    positionMap();
    if (!interactive) {
      window.addEventListener("resize", positionMap);
      return () => window.removeEventListener("resize", positionMap);
    }
  }, [map, pins, paths, interactive]);

  return <div className="hp-minimap-canvas">
    <div ref={host} className="hp-minimap-leaflet" />
    {(failed || tileFailed) && <span role="status" className="hp-minimap-notice">
      {failed ? "地図を読み込めませんでした。" : "背景地図を読み込めませんでした。"}
    </span>}
  </div>;
}

function MapForPattern({ pattern }: { pattern: Pattern }) {
  const token = pattern.detail_token;
  const [detail, setDetail] = useState<Detail | null>(null);
  const paths = useMemo(() => {
    const supplied = routePaths(detail?.paths ?? pattern.map_paths);
    if (supplied.length || token) return supplied;
    const legacy = ROUTE_SEGMENTS.map(({ key }) => {
      const encoded = pattern[key]?.geometry_polyline6;
      if (!encoded) return [];
      try { return decodePolyline6(encoded); }
      catch { return []; }
    });
    return legacy.some((line) => line.length > 1) ? legacy : [];
  }, [detail, pattern, token]);
  const pins = useMemo<Pins>(() => ({
    entry: paths[1]?.[0] ?? point(pattern.entry_lat, pattern.entry_lng),
    exit: paths[1]?.at(-1) ?? point(pattern.exit_lat, pattern.exit_lng),
  }), [paths, pattern.entry_lat, pattern.entry_lng, pattern.exit_lat, pattern.exit_lng]);
  const [visible, setVisible] = useState(false);
  const [opened, setOpened] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const frame = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const request = useRef<AbortController | null>(null);
  const canShowMini = Boolean(pins.entry || pins.exit || paths.length);

  useEffect(() => {
    if (!canShowMini || !frame.current) return;
    if (typeof IntersectionObserver === "undefined") {
      const timer = window.setTimeout(() => setVisible(true), 0);
      return () => window.clearTimeout(timer);
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [canShowMini]);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (!opened || !dialog.current) return;
    const modal = dialog.current;
    const overflow = document.body.style.overflow;
    modal.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      if (modal.open) modal.close();
      document.body.style.overflow = overflow;
    };
  }, [opened]);

  async function loadDetail() {
    if (!token || paths.length || request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const timeout = window.setTimeout(() => controller.abort("timeout"), 330_000);
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${apiBase}/api/highway-pick/route/detail/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ "token": token }),
        signal: controller.signal,
      });
      const result = await readRouteResponse<Detail>(response);
      if (!routePaths(result?.paths).length) throw new Error("経路線を取得できませんでした。");
      if (!controller.signal.aborted) setDetail(result);
    } catch (reason) {
      if (!controller.signal.aborted || controller.signal.reason === "timeout") {
        setError(controller.signal.aborted
          ? "経路の取得がタイムアウトしました。もう一度お試しください。"
          : reason instanceof TypeError
            ? "地図の経路を取得できませんでした。通信状態を確認してください。"
            : reason instanceof Error ? reason.message : "経路線を取得できませんでした。");
      }
    } finally {
      window.clearTimeout(timeout);
      if (request.current === controller) {
        request.current = null;
        if (!controller.signal.aborted || controller.signal.reason === "timeout") setLoading(false);
      }
    }
  }

  function openMap() {
    setOpened(true);
    void loadDetail();
  }

  function closeMap() {
    dialog.current?.close();
    setOpened(false);
    trigger.current?.focus();
  }

  if (!canShowMini && !token) {
    return <p className="hp-minimap hp-minimap-unavailable" title="このルートには表示できる地図データがありません。">地図なし</p>;
  }
  return <div className="hp-minimap">
    {canShowMini ? <>
      <div className="hp-minimap-frame" ref={frame}>
        {visible && <Canvas interactive={false} pins={pins} paths={paths} />}
        <button ref={trigger} type="button" className="hp-minimap-trigger" onClick={openMap}
          aria-label={`${pattern.entry}から${pattern.exit}の大きな地図を開く`} aria-haspopup="dialog" title="地図を拡大">
          <i className="bi bi-arrows-fullscreen" aria-hidden="true" />
        </button>
      </div>
      <p className="visually-hidden hp-minimap-caption">
        {pins.entry && <span className="hp-minimap-entry">入口</span>}
        {pins.exit && <span className="hp-minimap-exit">出口</span>}
        {paths.length ? "経路線を表示中" : token ? "経路線は地図を開くと取得します" : "ICの位置のみ表示"}
      </p>
    </> : <button ref={trigger} type="button" className="btn btn-outline-secondary btn-sm"
      aria-haspopup="dialog" onClick={openMap}>地図を表示</button>}
    {opened && <dialog ref={dialog} className="hp-minimap-dialog"
      aria-label={`${pattern.entry}から${pattern.exit}の経路地図`}
      onCancel={(event) => { event.preventDefault(); closeMap(); }}
      onClick={(event) => { if (event.target === event.currentTarget) closeMap(); }}>
      <div className="hp-minimap-dialog-inner">
        <div className="hp-minimap-dialog-header">
          <strong>{pattern.entry} → {pattern.exit}</strong>
          <button autoFocus type="button" className="btn btn-outline-secondary btn-sm" onClick={closeMap}>閉じる</button>
        </div>
        {loading && <p role="status">経路を取得しています…</p>}
        {error && <div><p role="alert">{error}</p><button type="button" className="btn btn-outline-secondary btn-sm"
          onClick={() => { void loadDetail(); }}>もう一度取得</button></div>}
        {canShowMini && <>
          <Canvas interactive pins={pins} paths={paths} />
          <p className="hp-minimap-caption">
            {pins.entry && <span className="hp-minimap-entry">入口</span>}
            {pins.exit && <span className="hp-minimap-exit">出口</span>}
            {paths.length ? "青：一般道 ／ 紫：高速" : !token ? "この検索結果に経路線は含まれていません。" : null}
          </p>
          <p className="hp-minimap-caption">
            {detail?.total_distance_km ?? pattern.total_distance_km} km ・
            {Math.round(detail?.total_duration_min ?? pattern.total_duration_min)} 分 ・
            ¥{(detail?.total_toll_yen ?? pattern.total_toll_yen).toLocaleString("ja-JP")}
          </p>
        </>}
      </div>
    </dialog>}
  </div>;
}

export default function RouteMiniMap({ pattern }: { pattern: Pattern }) {
  return <MapForPattern key={pattern.detail_token ?? "inline"} pattern={pattern} />;
}
