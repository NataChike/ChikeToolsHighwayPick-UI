import { useState } from "react";
import { Link } from "react-router-dom";
import RouteForm from "../../components/layout/route_form/RouteForm";
import ResultsList from "../../components/layout/results_list/ResultsList";
import { getRoute } from "../../api/route-api";
import type { RouteResponse } from "../../types/route";
import type { LatLng } from "../../types/latLng";
import { recentUpdateLogs } from "../../data/updateLogs";
import "./Home.css";

export default function Home() {
  const [result, setResult] = useState<RouteResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(origin: string, destination: string, originCoords: LatLng | null) {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await getRoute({
        origin,
        destination,
        ...(originCoords ? { origin_lat: originCoords.lat, origin_lng: originCoords.lng } : {}),
      });
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "予期しないエラーが発生しました");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="home-page py-4">
      <div className="page-heading mb-4">
        <h2 className="fw-bold mb-1">ハイウェイピック</h2>
        <p className="text-muted mb-0">高速と下道を組み合わせた料金計算をし、一番コスパの良いルートを見つけることができます。</p>
        <p className="text-muted mb-0">　※検索結果が正しくない可能性があります。念のため、他マップアプリと併用して使用することをお勧めいたします。</p>
      </div>

      <section className="recent-updates mb-4" aria-labelledby="recent-updates-heading">
        <div className="d-flex justify-content-between align-items-center gap-3 mb-2 flex-wrap">
          <h3 id="recent-updates-heading" className="h6 mb-0">
            更新情報
          </h3>
          <Link to="/updates" className="btn btn-outline-secondary btn-sm">
            更新履歴一覧 &raquo;
          </Link>
        </div>
        <ul className="list-unstyled small mb-0">
          {recentUpdateLogs.map((update) => (
            <li key={`${update.date}-${update.category}-${update.content}`}>
              <span className="badge">{update.category}</span>
              <span>{update.date}</span>
              <span>{update.content}</span>
            </li>
          ))}
        </ul>
      </section>

      <RouteForm onSubmit={handleSubmit} loading={loading} />

      {error && (
        <div className="alert alert-danger d-flex align-items-start gap-2" role="alert">
          <i className="bi bi-exclamation-triangle-fill mt-1"></i>
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="d-flex align-items-center gap-2 text-muted mb-4">
          <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
          ルートとIC情報を取得しています…
        </div>
      )}

      {result && !loading && <ResultsList result={result} />}
    </div>
  );
}
