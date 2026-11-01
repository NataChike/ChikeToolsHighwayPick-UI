import type { ReactNode } from "react";
import { useEffect } from "react";
import Header from "../src/components/layout/header/Header";
import Footer from "../src/components/layout/footer/Footer";
import SidebarLeft from "../src/components/layout/sidebar_left/SidebarLeft";
import SidebarRight from "../src/components/layout/sidebar_right/SidebarRight";
import Induction from "../src/components/layout/induction/Induction";
import "../src/index.css";
import "bootstrap/dist/css/bootstrap.min.css";
import "bootstrap-icons/font/bootstrap-icons.css";
import "../src/styles/global.css";
import "../src/styles/Responsive.css";

export default function Layout({ children }: { children: ReactNode }) {
  useEffect(() => {
    void import("bootstrap/dist/js/bootstrap.bundle.min.js");
  }, []);

  return (
    <div className="d-flex flex-column min-vh-100">
      <Header />
      <Induction />
      <main className="container-fluid flex-grow-1 row">
        <SidebarLeft />
        <div className="col-lg-8 col-12">{children}</div>
        <SidebarRight />
      </main>
      <Footer />
    </div>
  );
}
