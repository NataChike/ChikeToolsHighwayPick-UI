import { useEffect, useId, useRef, useState } from "react";
import type { CoursePattern } from "../../types/courcePattern";
import { hasRouteGeometry, ROUTE_SEGMENTS } from "./route-geometry";
import RouteMapCanvas from "./RouteMapCanvas";
import "./RouteMap.css";

function RouteLegend() {
  return <div className="route-map-legend" aria-label="区間の色分け">
    {ROUTE_SEGMENTS.map(({ key, label, color }) => <span key={key}>
      <i style={{ backgroundColor: color }} aria-hidden="true" />{label}
    </span>)}
  </div>;
}

function RouteMapModal({ pattern, onClose }: { pattern: CoursePattern; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const title = useId();
  useEffect(() => {
    const modal = dialog.current;
    if (!modal) return;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    modal.showModal();
    document.body.style.overflow = "hidden";
    close.current?.focus();
    return () => {
      if (modal.open) modal.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);
  return <dialog ref={dialog} className="route-map-dialog" aria-labelledby={title}
    onCancel={(event) => { event.preventDefault(); onClose(); }}
    onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="route-map-modal-content">
      <header className="route-map-modal-header">
        <div>
          <h2 id={title}>{pattern.entry} → {pattern.exit}</h2>
          <p>¥{pattern.total_toll_yen.toLocaleString("ja-JP")} · {pattern.total_distance_km} km · {Math.round(pattern.total_duration_min)}分</p>
        </div>
        <button ref={close} type="button" className="btn btn-outline-secondary btn-sm" onClick={onClose}
          aria-label="ルート地図を閉じる">閉じる <span aria-hidden="true">×</span></button>
      </header>
      <div className="route-map-modal-map"><RouteMapCanvas pattern={pattern} interactive /></div>
      <footer><RouteLegend /><p className="small text-muted mb-0">ドラッグで移動、＋・−で拡大縮小できます。</p></footer>
    </div>
  </dialog>;
}

export default function PatternRouteMap({ pattern }: { pattern: CoursePattern }) {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [open, setOpen] = useState(false);
  const available = hasRouteGeometry(pattern);
  useEffect(() => {
    const element = container.current;
    if (!element || !available) return;
    if (typeof IntersectionObserver === "undefined") {
      // A supported fallback: this browser still gets a map without the visibility optimization.
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "0px" });
    observer.observe(element);
    return () => observer.disconnect();
  }, [available]);
  return <div className="pattern-route-map mb-3" ref={container}>
    {available ? <>
      <div className="route-mini-map">
        {visible ? <RouteMapCanvas pattern={pattern} /> : <div className="route-map-placeholder">ルート地図</div>}
        <button className="route-mini-map-open" type="button" onClick={() => setOpen(true)}
          aria-label={`${pattern.entry}から${pattern.exit}のルート地図を拡大`}>
          <span>地図を拡大 <i className="bi bi-arrows-fullscreen" aria-hidden="true" /></span>
        </button>
      </div>
      <RouteLegend />
      {open && <RouteMapModal pattern={pattern} onClose={() => setOpen(false)} />}
    </> : <p className="route-map-unavailable small text-muted mb-0">
      経路の地図データがありません。APIを更新して再検索してください。
    </p>}
  </div>;
}
