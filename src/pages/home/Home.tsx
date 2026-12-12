import { useRef, useState } from "react";
import RouteForm from "../../components/layout/route_form/RouteForm";
import ResultsList from "../../components/layout/results_list/ResultsList";

import {
  refinementRequest,
  searchLevelLabel,
} from "../../api/search-level";

import { getRoute } from "../../api/route-api";
import { geocodeLocation } from "../../api/geocoding-api";

import type {
  RouteRequest,
  RouteResponse,
  SearchLevel,
} from "../../types/route";

import type { LatLng } from "../../types/latLng";
import type {
  GeocodingResponse,
  GeocodingRequest,
} from "../../types/geocoding";

import { recentUpdateLogs } from "../../data/updateLogs";
import "./Home.css";

export default function Home() {
  const [result, setResult] = useState<RouteResponse | null>(null);

  const [geocodingResult, setGeocodingResult] =
    useState<GeocodingResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchLevel, setSearchLevel] =
    useState<SearchLevel>("standard");

  const [lastRequest, setLastRequest] =
    useState<RouteRequest | null>(null);

  const [lastOrigin, setLastOrigin] = useState("");
  const [lastDestination, setLastDestination] = useState("");

  const busy = useRef(false);

  async function search(
    request: GeocodingRequest,
    origin: string,
    destination: string
  ) {
    if (busy.current) return;

    busy.current = true;
    setLoading(true);
    setError(null);

    setResult(null);
    setLastRequest(null);

    try {
      // ① 住所から座標を取得
      const geoData = await geocodeLocation(request);

      setGeocodingResult(geoData);

      // ② 出発地の座標を決定
      const originCoordinates: LatLng | undefined =
        request.origin_lat !== undefined &&
        request.origin_lng !== undefined
          ? {
              lat: request.origin_lat,
              lng: request.origin_lng,
            }
          : geoData.origin_results[0]?.coordinates;

      // ③ 目的地の座標を決定
      const destinationCoordinates: LatLng | undefined =
        request.destination_lat !== undefined &&
        request.destination_lng !== undefined
          ? {
              lat: request.destination_lat,
              lng: request.destination_lng,
            }
          : geoData.destination_results[0]?.coordinates;

      // ④ 座標が取得できなかった場合
      if (!originCoordinates) {
        throw new Error("出発地の座標を取得できませんでした");
      }

      if (!destinationCoordinates) {
        throw new Error("目的地の座標を取得できませんでした");
      }

      // ⑤ ルートAPI用リクエストを作成
      const routeRequest: RouteRequest = {
        origin_lat: originCoordinates.lat,
        origin_lng: originCoordinates.lng,

        destination_lat: destinationCoordinates.lat,
        destination_lng: destinationCoordinates.lng,

        search_level: searchLevel,
      };

      // ⑥ ルート情報を取得
      const routeData = await getRoute(routeRequest);

      // ⑦ 検索結果を保存
      setResult(routeData);
      setLastRequest(routeRequest);

      setLastOrigin(origin);
      setLastDestination(destination);

    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "予期しないエラーが発生しました"
      );
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  function handleSubmit(
    origin: string,
    destination: string,
    originCoords: LatLng | null,
    destinationCoords: LatLng | null,
    selectedSearchLevel: SearchLevel
  ) {
    setSearchLevel(selectedSearchLevel);

    const request: GeocodingRequest = {
      origin,
      destination,

      ...(originCoords
        ? {
            origin_lat: originCoords.lat,
            origin_lng: originCoords.lng,
          }
        : {}),

      ...(destinationCoords
        ? {
            destination_lat: destinationCoords.lat,
            destination_lng: destinationCoords.lng,
          }
        : {}),
    };

    void search(request, origin, destination);
  }

  const refinedRequest =
    result && lastRequest
      ? refinementRequest(lastRequest, result)
      : null;

  async function handleRefine() {
    if (!refinedRequest || busy.current) return;

    busy.current = true;
    setLoading(true);
    setError(null);

    try {
      setSearchLevel(
        refinedRequest.search_level ?? "standard"
      );

      const routeData = await getRoute(refinedRequest);

      setResult(routeData);
      setLastRequest(refinedRequest);

    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "予期しないエラーが発生しました"
      );
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  return (
    <>
      {/* <AdsenseLoader /> */}
      <div className="home-page py-4">

        {/* =========================
            ページ概要
        ========================== */}
        <section className="mb-4">
          <h1 className="fw-bold mb-3">ハイウェイピック</h1>
          <p>
            ハイウェイピックは、高速道路と一般道を組み合わせたルートを比較し、
            料金と所要時間のバランスから、自分に合ったルートを探すための無料ツールです。
          </p>
          <p>
            「全部高速だと料金が高い」「全部下道だと時間がかかる」といった場合に、
            高速道路を使う区間を変えながら、コストと時間を比較できます。
          </p>
          <div className="alert alert-light border">
            <strong>こんなときに便利です</strong>
            <ul className="mb-0 mt-2">
              <li>高速料金を少しでも抑えたい</li>
              <li>下道を組み合わせたルートも比較したい</li>
              <li>料金だけでなく所要時間も見て決めたい</li>
              <li>旅行や長距離ドライブ前にルートを検討したい</li>
            </ul>
          </div>
          <p className="small text-muted mb-0">
            ※ 検索結果や料金が実際の道路状況・料金と異なる場合があります。
            必要に応じて道路会社や他の地図サービスの情報もご確認ください。
          </p>
        </section>

        {/* =========================
            ルート検索
        ========================== */}
        <section className="mb-5">
          <h2 className="h4 mb-3">ルートを比較する</h2>
          <p className="text-muted">
            出発地と目的地を入力して検索してください。
            高速道路と一般道を組み合わせた候補を比較できます。
          </p>
          <RouteForm onSubmit={handleSubmit} loading={loading}
            searchLevel={searchLevel} onSearchLevelChange={setSearchLevel} />
          {error && (
            <div
              className="alert alert-danger d-flex align-items-start gap-2"
              role="alert"
            >
              <i className="bi bi-exclamation-triangle-fill mt-1"></i>
              <span>{error}</span>
            </div>
          )}
          {loading && (
            <div className="d-flex align-items-center gap-2 text-muted mb-4">
              <span
                className="spinner-border spinner-border-sm"
                role="status"
                aria-hidden="true"
              ></span>
              ルートとIC情報を取得しています…
            </div>
          )}
          {result && lastRequest && (
            <>
              <div className="border rounded p-3 mb-3" aria-live="polite">

                <p className="mb-1 fw-semibold">
                  {lastOrigin} → {lastDestination}
                </p>

                <p className="mb-2 small text-muted">
                  「
                  {searchLevelLabel(
                    result.search_level ??
                    lastRequest.search_level ??
                    "standard"
                  )}
                  」で検索した結果です。

                  {result.search_summary &&
                    ` 比較対象のIC: ${
                      result.search_summary.selected_ic_count
                    }/${
                      result.search_summary.available_ic_count
                    }地点。`}
                </p>

                {refinedRequest && (
                  <button
                    type="button"
                    className="btn btn-outline-secondary"
                    onClick={handleRefine}
                    disabled={loading}
                    data-testid="refine-search"
                  >
                    {loading
                      ? "詳しく検索中…"
                      : `もっと詳しく検索（${searchLevelLabel(
                          refinedRequest.search_level ?? "standard"
                        )}）`}
                  </button>
                )}
              </div>

              <ResultsList result={result} />
            </>
          )}
        </section>

        {/* =========================
            使い方
        ========================== */}
        <section className="py-4 border-top">
          <h2 className="h3 mb-4">ハイウェイピックの使い方</h2>
          <h3 className="h5">1. 出発地を入力</h3>
          <p>
            出発する場所を入力します。
            現在地ボタンを押せば、現在値の座標が自動入力されます。（位置情報の取得を許可する必要があります。）
          </p>
          <h3 className="h5 mt-4">2. 目的地を入力</h3>
          <p>
            到着したい場所を入力します。
            住所や施設名など、検索可能な形式で指定してください。
          </p>
          <h3 className="h5 mt-4">3. ルートを検索</h3>
          <p>
            検索すると、高速道路と一般道の組み合わせを考慮したルート候補を取得します。
          </p>
          <h3 className="h5 mt-4">4. 料金と時間を比較</h3>
          <p>
            表示された高速料金や所要時間を比較し、
            自分のドライブ予定に合ったルートを選びます。
          </p>
        </section>

        {/* =========================
            比較の考え方
        ========================== */}
        <section className="py-4 border-top">
          <h2 className="h3 mb-3">
            高速料金と所要時間はどう比較すればよい？
          </h2>
          <p>
            一番安いルートが、必ずしも一番使いやすいルートとは限りません。
            高速料金が少し安くなっても、到着時間が大幅に遅くなる場合は、
            高速道路を多めに使う方が便利なこともあります。
          </p>
          <p>
            逆に、所要時間がほとんど変わらないのに高速料金を大きく節約できる場合は、
            一般道を一部組み合わせるメリットがあります。
          </p>
          <p>
            ハイウェイピックでは、
            単純に「最安ルート」を選ぶのではなく、
            料金と所要時間のバランスを見てルートを選ぶことを想定しています。
          </p>
        </section>

        {/* =========================
            利用シーン
        ========================== */}
        <section className="py-4 border-top">
          <h2 className="h3 mb-3">こんな場面で使えます</h2>
          <div className="row g-3">
            <div className="col-md-4">
              <div className="card h-100">
                <div className="card-body">
                  <h3 className="h5">長距離ドライブ</h3>
                  <p className="mb-0">
                    高速道路をどこまで使うか検討したいときに、
                    料金と時間を比較できます。
                  </p>
                </div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="card h-100">
                <div className="card-body">
                  <h3 className="h5">高速料金の節約</h3>
                  <p className="mb-0">
                    全区間を高速で走る場合と、
                    一般道を組み合わせる場合を比較できます。
                  </p>
                </div>
              </div>
            </div>
            <div className="col-md-4">
              <div className="card h-100">
                <div className="card-body">
                  <h3 className="h5">旅行前のルート検討</h3>
                  <p className="mb-0">
                    旅行前に複数のルート候補を確認し、
                    予算と移動時間の目安を考える材料にできます。
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================
            FAQ
        ========================== */}
        <section className="py-4 border-top">
          <h2 className="h3 mb-4">よくある質問</h2>
          <div className="accordion" id="highwayPickFaq">
            <div className="accordion-item">
              <h3 className="accordion-header">
                <button
                  className="accordion-button"
                  type="button"
                  data-bs-toggle="collapse"
                  data-bs-target="#faq1"
                >
                  表示される高速料金は実際の料金と完全に一致しますか？
                </button>
              </h3>
              <div
                id="faq1"
                className="accordion-collapse collapse show"
                data-bs-parent="#highwayPickFaq"
              >
                <div className="accordion-body">
                  道路料金の改定、割引条件、経路判定などにより、
                  実際の料金と差が出る場合があります。
                  最終的な料金は道路会社の案内もあわせて確認してください。
                </div>
              </div>
            </div>
            <div className="accordion-item">
              <h3 className="accordion-header">
                <button
                  className="accordion-button collapsed"
                  type="button"
                  data-bs-toggle="collapse"
                  data-bs-target="#faq2"
                >
                  渋滞や事故は考慮されますか？
                </button>
              </h3>
              <div
                id="faq2"
                className="accordion-collapse collapse"
                data-bs-parent="#highwayPickFaq"
              >
                <div className="accordion-body">
                  {/* 実装仕様に合わせて変更 */}
                  リアルタイムの渋滞や事故情報は反映しておりません。
                  出発前には最新の道路交通情報も確認してください。
                </div>
              </div>
            </div>
            <div className="accordion-item">
              <h3 className="accordion-header">
                <button
                  className="accordion-button collapsed"
                  type="button"
                  data-bs-toggle="collapse"
                  data-bs-target="#faq3"
                >
                  表示される料金はETC料金ですか？
                </button>
              </h3>
              <div
                id="faq3"
                className="accordion-collapse collapse"
                data-bs-parent="#highwayPickFaq"
              >
                <div className="accordion-body">
                  {/* ここも実装に合わせて変更 */}
                  基本的にはすべてETC（昼）料金です。
                  通常料金が知りたい場合は、他サービスをご利用ください。
                </div>
              </div>
            </div>

            <div className="accordion-item">
              <h3 className="accordion-header">
                <button
                  className="accordion-button collapsed"
                  type="button"
                  data-bs-toggle="collapse"
                  data-bs-target="#faq4"
                >
                  スマートフォンでも使えますか？
                </button>
              </h3>
              <div
                id="faq4"
                className="accordion-collapse collapse"
                data-bs-parent="#highwayPickFaq"
              >
                <div className="accordion-body">
                  はい。PC、スマートフォン、タブレットのブラウザから利用できます。
                </div>
              </div>
            </div>

            <div className="accordion-item">
              <h3 className="accordion-header">
                <button
                  className="accordion-button collapsed"
                  type="button"
                  data-bs-toggle="collapse"
                  data-bs-target="#faq5"
                >
                  無料で利用できますか？
                </button>
              </h3>
              <div
                id="faq5"
                className="accordion-collapse collapse"
                data-bs-parent="#highwayPickFaq"
              >
                <div className="accordion-body">
                  はい。ハイウェイピックは無料で利用できます。
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* =========================
            注意事項
        ========================== */}
        <section className="py-4 border-top">
          <h2 className="h3 mb-3">利用上の注意</h2>
          <p>
            ハイウェイピックの検索結果は、
            ドライブ計画を補助するための参考情報として提供しています。
          </p>
          <p>
            道路工事、通行止め、渋滞、料金改定、ETC割引条件などにより、
            実際のルート、所要時間、料金と異なる場合があります。
          </p>
          <p>
            実際に運転する際は、道路標識や道路会社の公式情報、
            最新の交通情報を優先してください。
          </p>
        </section>

        {/* =========================
            更新情報
        ========================== */}
        <section
          className="recent-updates mb-4"
          aria-labelledby="recent-updates-heading"
        >
          <div className="d-flex justify-content-between align-items-center gap-3 mb-2 flex-wrap">
            <h2 id="recent-updates-heading" className="h3 mb-4">
              更新情報
            </h2>
            <a href="/highway-pick/updates/" className="btn btn-outline-secondary btn-sm">
              更新履歴一覧 &raquo;
            </a>
          </div>
          <ul className="list-unstyled small mb-0">
            {recentUpdateLogs.map((update) => (
              <li
                key={`${update.date}-${update.category}-${update.content}`}
                className="mb-1"
              >
                <span className="badge me-2">{update.category}</span>
                <span className="me-2">{update.date}</span>
                <span>{update.content}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
