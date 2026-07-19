import { useEffect, useState } from "react";
import { AppHeader } from "./components/AppHeader";
import { DemoBadge } from "./components/DemoBadge";
import { LoadingPanel } from "./components/LoadingPanel";
import { Nav } from "./components/Nav";
import { useLanguage } from "./i18n/LanguageContext";
import { authProvider } from "./lib/authProvider";
import { mockDataProvider } from "./lib/mockDataProvider";
import { About } from "./pages/About";
import { Geospatial } from "./pages/Geospatial";
import { LiveScan } from "./pages/LiveScan";
import { ModelPerformance } from "./pages/ModelPerformance";
import { Overview } from "./pages/Overview";
import { Provenance } from "./pages/Provenance";
import { InvestorDemo } from "./pages/InvestorDemo";
import { useMissionStore } from "./store/useMissionStore";
import type { MissionData } from "./types";

export default function App() {
  const demoMode = new URLSearchParams(window.location.search).get("demo") === "1";
  return demoMode ? <InvestorDemo /> : <LegacyApp />;
}

function LegacyApp() {
  const { dir, t } = useLanguage();
  const currentView = useMissionStore((state) => state.currentView);
  const setAuthSession = useMissionStore((state) => state.setAuthSession);
  const [data, setData] = useState<MissionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadMissionData() {
      try {
        setLoading(true);
        const missionData = await mockDataProvider.getMissionData();
        if (!cancelled) setData(missionData);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Unknown data-provider error");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadMissionData();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    authProvider.getSession().then((user) => {
      if (!cancelled && user) setAuthSession(user);
    });
    return () => {
      cancelled = true;
    };
  }, [setAuthSession]);

  if (loading) return <LoadingPanel label={t("common.loading")} />;

  if (error || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6">
        <section className="panel panel-cut max-w-xl p-6">
          <div className="tracked-label text-alert">{t("common.dataError")}</div>
          <p className="body-copy mt-4">{error ?? t("common.noData")}</p>
        </section>
      </main>
    );
  }

  return (
    <div dir={dir}>
      <AppHeader />
      {data.source === "mock" && <DemoBadge />}
      <Nav />
      <main
        className={[
          "min-h-screen px-4 pb-24 pt-24 lg:px-6 lg:pb-8",
          dir === "rtl" ? "lg:mr-64" : "lg:ml-64"
        ].join(" ")}
      >
        {currentView === "overview" && <Overview data={data} />}
        {currentView === "live" && <LiveScan data={data} />}
        {currentView === "geospatial" && <Geospatial data={data} />}
        {currentView === "performance" && <ModelPerformance data={data} />}
        {currentView === "provenance" && <Provenance data={data} />}
        {currentView === "about" && <About data={data} />}
      </main>
    </div>
  );
}
