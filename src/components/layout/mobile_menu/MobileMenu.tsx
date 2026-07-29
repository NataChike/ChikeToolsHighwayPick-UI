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
                        <Link to="/manager-profile" onClick={onClose}>
                            <i className="bi bi-person-circle"></i>
                            管理者プロフィール
                        </Link>
                    </li>

                    <li>
                        <Link to="/contact" onClick={onClose}>
                            <i className="bi bi-envelope-fill"></i>
                            お問い合わせ
                        </Link>
                    </li>
                </ul>
            </div>
        </div>
    );
}