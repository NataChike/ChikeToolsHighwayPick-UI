import { useMemo, useState } from "react";
import type { RouteResponse } from "../../../types/route";
import PatternCard from "../pattern_card/PatternCard";
import PatternFilters, { DEFAULT_FILTERS, type FilterState } from "../pattern_filters/PatternFilters";
import "./ResultsList.css";

function yen(v: number) {
  return `¥${v.toLocaleString("ja-JP")}`;
}

type Props = {
  result: RouteResponse;
};

export default function ResultsList({ result }: Props) {
  const {
    origin,
    destination,
    fastest_route_distance_km,
    fastest_route_duration_min,
    fastest_route_toll_yen,
    toll_estimation_note,
    interchanges,
    patterns,
  } = result;

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);

  const visiblePatterns = useMemo(() => {
    const maxDistance = filters.maxDistanceKm === "" ? null : Number(filters.maxDistanceKm);
    const maxToll = filters.maxTollYen === "" ? null : Number(filters.maxTollYen);
    const h = filters.maxDurationH === "" ? 0 : Number(filters.maxDurationH);
    const m = filters.maxDurationM === "" ? 0 : Number(filters.maxDurationM);
    const hasMaxDuration = filters.maxDurationH !== "" || filters.maxDurationM !== "";
    const maxDurationMin = hasMaxDuration ? h * 60 + m : null;

    const filtered = patterns.filter((p) => {
      if (maxDistance != null && p.total_distance_km > maxDistance) return false;
      if (maxToll != null && p.total_toll_yen > maxToll) return false;
      if (maxDurationMin != null && p.total_duration_min > maxDurationMin) return false;
      return true;
    });

    const sorted = [...filtered];
    if (filters.sortKey === "toll") {
      sorted.sort((a, b) => a.total_toll_yen - b.total_toll_yen);
    } else if (filters.sortKey === "distance") {
      sorted.sort((a, b) => a.total_distance_km - b.total_distance_km);
    } else if (filters.sortKey === "duration") {
      sorted.sort((a, b) => a.total_duration_min - b.total_duration_min);
    }
    return sorted;
  }, [patterns, filters]);

  const cheapest = visiblePatterns.length
    ? visiblePatterns.reduce((min, p) => (p.total_toll_yen < min.total_toll_yen ? p : min), visiblePatterns[0])
    : null;

  return (
    <div className="results-list">
      <div className="row g-3 mb-4">
        <div className="col-4">
          <div className="summary-chip card border-0 shadow-sm h-100">
            <div className="card-body text-center py-3">
              <div className="summary-label">最速ルート距離</div>
              <div className="summary-value">{fastest_route_distance_km} km</div>
            </div>
          </div>
        </div>
        <div className="col-4">
          <div className="summary-chip card border-0 shadow-sm h-100">
            <div className="card-body text-center py-3">
              <div className="summary-label">最速ルート所要時間</div>
              <div className="summary-value">{Math.round(fastest_route_duration_min)} 分</div>
            </div>
          </div>
        </div>
        <div className="col-4">
          <div className="summary-chip card border-0 shadow-sm h-100">
            <div className="card-body text-center py-3">
              <div className="summary-label">最速ルート料金(参考)</div>
              <div className="summary-value">
                {fastest_route_toll_yen != null ? yen(fastest_route_toll_yen) : "—"}
              </div>
            </div>
          </div>
        </div>
      </div>

      {patterns.length === 0 ? (
        <div className="alert alert-secondary">
          このルートでは、高速道路の利用区間内に検出できたIC/JCTが1つ以下でした。
          区間パターンを比較できるのは、経路上に2つ以上のICが検出された場合です。
          (区間が短い、またはIC情報が未整備の可能性があります)
        </div>
      ) : (
        <>
          <h2 className="h5 fw-bold mb-3">
            コースパターン ({visiblePatterns.length}/{patterns.length}件)
          </h2>
          {toll_estimation_note && (
            <p className="small text-muted" style={{ marginTop: -8, marginBottom: 16 }}>
              ※ {toll_estimation_note}
            </p>
          )}

          <PatternFilters filters={filters} onChange={setFilters} />

          {visiblePatterns.length === 0 ? (
            <div className="alert alert-secondary">
              条件に合うコースパターンがありません。フィルターを緩めてみてください。
            </div>
          ) : (
            visiblePatterns.map((p, i) => (
              <PatternCard
                key={`${p.entry}-${p.exit}-${i}`}
                pattern={p}
                isBest={p === cheapest}
                origin={origin}
                destination={destination}
              />
            ))
          )}
        </>
      )}

      <div className="detected-ic small text-muted mt-4">
        検出されたIC/JCT: {interchanges.map((ic) => ic.name).join(" → ") || "なし"}
      </div>
    </div>
  );
}
