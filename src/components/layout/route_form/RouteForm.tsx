import { useState, type FormEvent } from "react";
import type { SearchLevel } from "../../../types/route";
import { SEARCH_LEVELS } from "../../../api/search-level";
import type { LatLng } from "../../../types/latLng";
import "./RouteForm.css";

type Props = {
  onSubmit: (origin: string, destination: string, originCoords: LatLng | null, searchLevel: SearchLevel) => void;
  searchLevel: SearchLevel;
  onSearchLevelChange: (level: SearchLevel) => void;
  loading: boolean;
};

export default function RouteForm({ onSubmit, loading, searchLevel, onSearchLevelChange }: Props) {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [originCoords, setOriginCoords] = useState<LatLng | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  function handleOriginChange(value: string) {
    setOrigin(value);
    if (originCoords) setOriginCoords(null); // 手入力されたら現在地指定は解除
  }

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationError("この端末では位置情報を取得できません");
      return;
    }
    setLocating(true);
    setLocationError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setOriginCoords({ lat: latitude, lng: longitude });
        setOrigin(`現在地 (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`);
        setLocating(false);
      },
      (err) => {
        setLocationError(
          err.code === err.PERMISSION_DENIED
            ? "位置情報の利用が許可されていません(ブラウザの設定を確認してください)"
            : "現在地を取得できませんでした"
        );
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!origin.trim() || !destination.trim()) return;
    onSubmit(origin.trim(), destination.trim(), originCoords, searchLevel);
  }

  return (
    <form className="route-form card shadow-sm border-0 mb-4" onSubmit={handleSubmit}>
      <div className="card-body p-4">
        <div className="mb-3">
          <label htmlFor="origin" className="form-label fw-semibold">
            現在地・出発地
          </label>
          <div className="input-group">
            <input
              id="origin"
              type="text"
              className="form-control"
              placeholder="例: 東京都千代田区丸の内1-1-1"
              value={origin}
              onChange={(e) => handleOriginChange(e.target.value)}
              required
            />
            <button
              type="button"
              className="btn btn-outline-secondary locate-btn"
              onClick={handleUseCurrentLocation}
              disabled={locating || loading}
              title="現在地を出発地として使う"
            >
              <i className="bi bi-geo-alt-fill me-1"></i>
              {locating ? "取得中…" : "現在地"}
            </button>
          </div>
          {locationError && <div className="form-text text-danger">{locationError}</div>}
        </div>

        <div className="mb-4">
          <label htmlFor="destination" className="form-label fw-semibold">
            目的地
          </label>
          <input
            id="destination"
            type="text"
            className="form-control"
            placeholder="例: 大阪府大阪市北区梅田1-1-1"
            value={destination}
            onChange={(e) => setDestination(e.target.value)}
            required
          />
        </div>

        <fieldset className="mb-4" disabled={loading} aria-describedby="search-level-help">
          <legend className="form-label fw-semibold fs-6">検索の詳しさ</legend>
          <div className="row g-2">
            {SEARCH_LEVELS.map((option) => (
              <div className="col-6 col-lg-3" key={option.value}>
                <label className={`search-level-option h-100 ${searchLevel === option.value ? "is-selected" : ""}`}>
                  <span className="d-flex align-items-center gap-2">
                    <input className="form-check-input m-0" type="radio" name="search-level"
                      value={option.value} checked={searchLevel === option.value}
                      onChange={() => onSearchLevelChange(option.value)} />
                    <span className="fw-semibold">{option.label}</span>
                  </span>
                  <span className="d-block small text-muted mt-2">{option.description}</span>
                </label>
              </div>
            ))}
          </div>
          <div id="search-level-help" className="form-text mt-2">
            詳しく検索するほど、お得なルートを見つけやすくなりますが、検索時間が長くなります。
          </div>
        </fieldset>

        <button className="btn btn-primary w-100 submit-btn" type="submit" disabled={loading || locating}>
          {loading ? (
            <>
              <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
              コース検索中…
            </>
          ) : (
            <>
              <i className="bi bi-signpost-split-fill me-2"></i>
              コースを検索する
            </>
          )}
        </button>
      </div>
    </form>
  );
}
