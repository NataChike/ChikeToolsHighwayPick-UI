import Header from "./components/layout/header/Header";
import Footer from "./components/layout/footer/Footer";
import SidebarLeft from "./components/layout/sidebar_left/SidebarLeft";
import SidebarRight from "./components/layout/sidebar_right/SidebarRight";
import Induction from "./components/layout/induction/Induction";
import Router from "./Router";
import "./styles/global.css";
import "./styles/Responsive.css";



export default function App() {
  return (
    <>
        <div className="d-flex flex-column min-vh-100">
          <Header />
          <Induction />
          <main className="container-fluid flex-grow-1 row">
            <SidebarLeft />
            <div className="col-lg-8 col-12">
              <Router />
            </div>
            <SidebarRight />
          </main>
          <Footer />
        </div>
    </>
  );
}