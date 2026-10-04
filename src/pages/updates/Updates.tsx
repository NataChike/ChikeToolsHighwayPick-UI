import { Link } from "react-router-dom";
import { updateLogs } from "../../data/updateLogs";
import "./Updates.css";

export default function Updates() {
  return (
    <div className="updates-page py-4">
      <Link to="/" className="btn btn-outline-secondary back-link mb-4">
        <i className="bi bi-arrow-left me-1"></i>
        トップに戻る
      </Link>

      <div className="container-lg d-flex flex-column flex-grow-1 px-0">
        <h2 className="fw-bold mb-4">更新履歴</h2>
        <ul className="updates-list list-unstyled">
          {updateLogs.map((update) => (
            <li key={`${update.date}-${update.category}-${update.content}`}>
              <div className="d-flex align-items-center gap-2 mb-1 flex-wrap">
                <span className="badge">{update.category}</span>
                <strong>{update.date}</strong>
              </div>
              <p className="mb-0">{update.content}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
