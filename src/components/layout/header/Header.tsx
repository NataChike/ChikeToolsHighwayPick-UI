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
                    <a href="https://chiketools.com/">
                        <img
                            src="https://chiketools.com/image/siteLogo.png"
                            alt="site-logo"
                        />
                    </a>
                </div>

                {/* 中央：タイトル */}
                <h1 className="page-title">
                    ハイウェイピック
                </h1>

                {/* PCメニュー */}
                <div className="menu d-none d-md-flex align-items-center gap-4 text-decoration-none">
                    <a href="https://chiketools.com/blog/tool_info/highway-pick-release/">
                        <i className="bi bi-question-circle-fill"></i>
                        ツール説明
                    </a>

                    <Link to="/updates">
                        <i className="bi bi-clock-history"></i>
                        更新履歴
                    </Link>

                    <a href="https://chiketools.com/manager-profile">
                        <i className="bi bi-person-circle"></i>
                        管理者プロフィール
                    </a>

                    <a href="https://chiketools.com/contact">
                        <i className="bi bi-envelope-fill"></i>
                        お問い合わせ
                    </a>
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
