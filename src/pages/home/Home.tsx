import { useState } from "react";
import RouteForm from "../../components/layout/route_form/RouteForm";
import ResultsList from "../../components/layout/results_list/ResultsList";
import { getRoute } from "../../api/route-api";
import type { RouteResponse } from "../../types/route";
import type { LatLng } from "../../types/latLng";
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
        <p className="text-muted mb-0">　※料金が正確でない可能性があります。</p>
        <p className="text-muted mb-0">　※検索速度を維持するために、検索するICを一部省いています。</p>
      </div>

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
