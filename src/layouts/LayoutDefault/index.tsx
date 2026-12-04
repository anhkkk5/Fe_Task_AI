import { lazy, Suspense, useState } from "react";
import Sidebar from "./Sidebar";
import Main from "./Main";
import "./LayoutDefault.scss";

const OnboardingTour = lazy(() => import("../../components/OnboardingTour"));
const OnboardingMissions = lazy(
  () => import("../../components/OnboardingMissions"),
);

function LayoutDefault() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div
      className={`layout-default ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}
    >
      <Sidebar onCollapse={setSidebarCollapsed} />
      <div className="main-content-wrapper">
        <Main />
      </div>
      <Suspense fallback={null}>
        <OnboardingTour />
        <OnboardingMissions />
      </Suspense>
    </div>
  );
}

export default LayoutDefault;
