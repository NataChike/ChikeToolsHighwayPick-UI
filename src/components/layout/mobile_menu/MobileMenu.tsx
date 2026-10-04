import { Link } from "react-router-dom";
import "./MobileMenu.css";

type MobileMenuProps = {
    isOpen: boolean;
    onClose: () => void;
};

export default function MobileMenu({
    isOpen,
    onClose,
}: MobileMenuProps) {

    return (
        <div className={`mobile-menu d-md-none ${isOpen ? "open" : ""}`}>
            <div className="border-top p-3">
                <ul className="list-unstyled mb-0">
                    <li>
                        <a href="https://chiketools.com/blog/tool_info/highway-pick-release/">
                            <i className="bi bi-question-circle-fill"></i>
                            ツール説明
                        </a>
                    </li>

                    <li>
                        <Link to="/updates" onClick={onClose}>
                            <i className="bi bi-clock-history"></i>
                            更新履歴
                        </Link>
                    </li>

                    <li>
                        <a href="https://chiketools.com/manager-profile" onClick={onClose}>
                            <i className="bi bi-person-circle"></i>
                            管理者プロフィール
                        </a>
                    </li>

                    <li>
                        <a href="https://chiketools.com/contact" onClick={onClose}>
                            <i className="bi bi-envelope-fill"></i>
                            お問い合わせ
                        </a>
                    </li>
                </ul>
            </div>
        </div>
    );
}
