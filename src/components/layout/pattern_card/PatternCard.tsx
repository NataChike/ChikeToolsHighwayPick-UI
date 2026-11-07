import RouteMiniMap from "./route_minimap/RouteMiniMap";
import PatternRouteMap from "../../route_map/PatternRouteMap";
import { useState } from "react";
import type { CoursePattern } from "../../../types/courcePattern";
import type { LatLng } from "../../../types/latLng";
import "./PatternCard.css";

const NORMAL_FARE_NOTE = "ETC料金のデータが無いため通常料金を表示しています。";

function yen(v: number) {
  return `¥${v.toLocaleString("ja-JP")}`;
}

function buildUrl(origin: string, destination: string, avoidHighways: boolean) {
  const params = new URLSearchParams({
    api: "1",
    origin,
    destination,
    travelmode: "driving",
  });
  if (avoidHighways) params.set("avoid", "highways");
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

function buildSegmentUrls(pattern: CoursePattern, origin: LatLng, destination: LatLng) {
  const originParam = `${origin.lat},${origin.lng}`;
  const destParam = `${destination.lat},${destination.lng}`;
  const entryParam = `${pattern.entry_lat},${pattern.entry_lng}`;
  const exitParam = `${pattern.exit_lat},${pattern.exit_lng}`;

  return [
    { label: `① 出発地 → ${pattern.entry}(下道)`, url: buildUrl(originParam, entryParam, true) },
    { label: `② ${pattern.entry} → ${pattern.exit}(高速)`, url: buildUrl(entryParam, exitParam, false) },
    { label: `③ ${pattern.exit} → 目的地(下道)`, url: buildUrl(exitParam, destParam, true) },
  ];
}

function CopyLinkButton({ label, url }: { label: string; url: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt("このURLをコピーしてください", url);
    }
  }

  return (
    <button type="button" className="btn btn-outline-secondary btn-sm maps-link-btn" onClick={handleCopy}>
      <i className={`bi ${copied ? "bi-check2-circle text-success" : "bi-map"} me-1`}></i>
      {copied ? `${label}: コピーしました` : label}
    </button>
  );
}

type Props = {
  pattern: CoursePattern;
  isBest: boolean;
  origin: LatLng;
  destination: LatLng;
};

export default function PatternCard({ pattern: p, isBest, origin, destination }: Props) {
  const segmentUrls = buildSegmentUrls(p, origin, destination);
  const fareNote = p.pricing_note?.includes(NORMAL_FARE_NOTE)
    ? NORMAL_FARE_NOTE
    : p.pricing_note === "通常料金を表示しています。" ? p.pricing_note : null;

  return (
    <div className={`pattern-card card border-0 shadow-sm mb-3 ${isBest ? "best" : ""}`}>
      {isBest && <span className="badge best-badge">最安</span>}
      <div className="card-body">
        <div className="pattern-route mb-3">
          <span className="ic-badge">{p.entry}</span>
          <span className="arrow mx-2">→ 高速 →</span>
          <span className="ic-badge">{p.exit}</span>
        </div>

        <div className="row g-3 pattern-stats mb-3">
          <div className="col-4 stat">
            <div className="stat-value">{yen(p.total_toll_yen)}</div>
            <div className="stat-label">合計料金</div>
          </div>
          <div className="col-4 stat">
            <div className="stat-value">{p.total_distance_km} km</div>
            <div className="stat-label">{p.detail_token ? "概算距離" : "合計距離"}</div>
          </div>
          <div className="col-4 stat">
            <div className="stat-value">{Math.round(p.total_duration_min)} 分</div>
            <div className="stat-label">{p.detail_token ? "概算所要時間" : "合計所要時間"}</div>
          </div>
        </div>

        {fareNote && (
          <p className="small text-muted mb-3" role="note">
            {fareNote}
          </p>
        )}

        <p className="pattern-detail text-muted small mb-3">
          一般道(出発→{p.entry}): {p.approach.distance_km}km / 高速({p.entry}→{p.exit}):{" "}
          {p.highway.distance_km}km・{yen(p.highway.toll_yen || 0)} / 一般道({p.exit}→到着):{" "}
          {p.departure.distance_km}km
        </p>

        {p.detail_token || p.map_paths?.some((path) => path.length > 1)
          ? <RouteMiniMap pattern={p} />
          : <PatternRouteMap pattern={p} />}

        <div className="d-flex flex-column gap-2">
          {segmentUrls.map((seg) => (
            <CopyLinkButton key={seg.label} label={seg.label} url={seg.url} />
          ))}
        </div>
      </div>
    </div>
  );
}
