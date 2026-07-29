import "./PatternFilters.css";

export type SortKey = "toll" | "distance" | "duration";

export type FilterState = {
  sortKey: SortKey;
  maxDistanceKm: string;
  maxTollYen: string;
  maxDurationH: string;
  maxDurationM: string;
};

export const DEFAULT_FILTERS: FilterState = {
  sortKey: "toll",
  maxDistanceKm: "",
  maxTollYen: "",
  maxDurationH: "",
  maxDurationM: "",
};

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: "toll", label: "料金が安い順" },
  { value: "distance", label: "距離が短い順" },
  { value: "duration", label: "時間が短い順" },
];

type Props = {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
};

export default function PatternFilters({ filters, onChange }: Props) {
  const { sortKey, maxDistanceKm, maxTollYen, maxDurationH, maxDurationM } = filters;

  function set<K extends keyof FilterState>(key: K, value: FilterState[K]) {
    onChange({ ...filters, [key]: value });
  }

  return (
    <div className="pattern-filters card border-0 shadow-sm mb-3">
      <div className="card-body py-3 d-flex flex-wrap gap-3 align-items-center">
        <div className="filter-item">
          <label htmlFor="sortKey" className="form-label small fw-semibold mb-1">
            並び替え
          </label>
          <select
            id="sortKey"
            className="form-select form-select-sm"
            value={sortKey}
            onChange={(e) => set("sortKey", e.target.value as SortKey)}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-item">
          <label htmlFor="maxDistance" className="form-label small fw-semibold mb-1">
            距離の上限
          </label>
          <div className="input-group input-group-sm">
            <input
              id="maxDistance"
              type="number"
              min={0}
              inputMode="numeric"
              className="form-control"
              placeholder="指定なし"
              value={maxDistanceKm}
              onChange={(e) => set("maxDistanceKm", e.target.value)}
            />
            <span className="input-group-text">km以内</span>
          </div>
        </div>

        <div className="filter-item">
          <label htmlFor="maxToll" className="form-label small fw-semibold mb-1">
            料金の上限
          </label>
          <div className="input-group input-group-sm">
            <input
              id="maxToll"
              type="number"
              min={0}
              inputMode="numeric"
              className="form-control"
              placeholder="指定なし"
              value={maxTollYen}
              onChange={(e) => set("maxTollYen", e.target.value)}
            />
            <span className="input-group-text">円以内</span>
          </div>
        </div>

        <div className="filter-item">
          <label htmlFor="maxDurationH" className="form-label small fw-semibold mb-1">
            時間の上限
          </label>
          <div className="input-group input-group-sm duration-group">
            <input
              id="maxDurationH"
              type="number"
              min={0}
              inputMode="numeric"
              className="form-control"
              placeholder="0"
              value={maxDurationH}
              onChange={(e) => set("maxDurationH", e.target.value)}
            />
            <span className="input-group-text">時間</span>
            <input
              type="number"
              min={0}
              max={59}
              inputMode="numeric"
              className="form-control"
              placeholder="0"
              value={maxDurationM}
              onChange={(e) => set("maxDurationM", e.target.value)}
            />
            <span className="input-group-text">分以内</span>
          </div>
        </div>
      </div>
    </div>
  );
}
