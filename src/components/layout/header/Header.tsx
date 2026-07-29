import { useState } from "react";
import { Link } from "react-router-dom";
import "./Header.css";
import MobileMenu from "../mobile_menu/MobileMenu";


export default function Header() {
    const [isMenuOpen, setIsMenuOpen] = useState(false);

    return (
        <>
            <header className="d-flex flex-row align-items-center justify-content-between">

                {/* 左：ロゴ */}
                <div className="icon d-flex align-items-center">
                    <Link to="/">
                        <img
                            src="/image/ちけの便利ツール_紫.png"
                            alt="ちけの便利ツール"
                        />
                    </Link>
                </div>

                {/* 中央：タイトル */}
                <h1 className="page-title">
                    ちけの便利ツール
                </h1>

                {/* PCメニュー */}
                <div className="menu d-none d-md-flex align-items-center gap-4 text-decoration-none">
                    <Link to="/manager-profile">
                        <i className="bi bi-person-circle"></i>
                        管理者プロフィール
                    </Link>

                    <Link to="/contact">
                        <i className="bi bi-envelope-fill"></i>
                        お問い合わせ
                    </Link>
                </div>

                {/* SPハンバーガー */}
                <div className="d-flex d-md-none align-items-center">
                    <button
                        className="btn"
                        onClick={() => setIsMenuOpen(!isMenuOpen)}
                        aria-label="Toggle navigation"
                    >
                        <i className="bi bi-list fs-2"></i>
                    </button>
                </div>

            </header>

            {/* MobileMenu呼び出し */}
            <MobileMenu
                isOpen={isMenuOpen}
                onClose={() => setIsMenuOpen(false)}
            />
        </>
    );
}