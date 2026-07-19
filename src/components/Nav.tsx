import type { ViewId } from "../types";
import { useLanguage } from "../i18n/LanguageContext";
import { useMissionStore } from "../store/useMissionStore";

const navItems: Array<{ id: ViewId; key: string }> = [
  { id: "overview", key: "nav.overview" },
  { id: "live", key: "nav.live" },
  { id: "geospatial", key: "nav.geospatial" },
  { id: "performance", key: "nav.performance" },
  { id: "provenance", key: "nav.provenance" },
  { id: "about", key: "nav.about" }
];

export function Nav() {
  const { dir, t } = useLanguage();
  const currentView = useMissionStore((state) => state.currentView);
  const setView = useMissionStore((state) => state.setView);

  return (
    <>
      <aside
        className={[
          "fixed top-16 z-30 hidden h-[calc(100vh-4rem)] w-64 border-surface-line bg-void/88 px-4 py-6 backdrop-blur-xl lg:block",
          dir === "rtl" ? "right-0 border-l" : "left-0 border-r"
        ].join(" ")}
      >
        <div className="mb-8">
          <div className="tracked-label">{t("app.org")}</div>
          <div className="mt-4 font-sans text-[15px] font-medium uppercase tracking-[0.04em] text-bone">
            {t("app.name")}
          </div>
          <div className="micro-caption mt-2">
            {t("app.version")}
          </div>
        </div>

        <nav className="space-y-2">
          {navItems.map((item) => {
            const active = item.id === currentView;
            return (
              <button
                key={item.id}
                className={[
                  "relative w-full px-4 py-4 font-sans text-[15px] font-medium uppercase tracking-[0.04em] transition",
                  dir === "rtl" ? "text-right" : "text-left",
                  active
                    ? [
                        "text-bone before:absolute before:top-2 before:h-[calc(100%-16px)] before:w-[2px] before:bg-gt-cyan before:shadow-glow-cyan",
                        dir === "rtl" ? "before:right-0" : "before:left-0"
                      ].join(" ")
                    : "text-ash hover:text-bone"
                ].join(" ")}
                onClick={() => setView(item.id)}
              >
                {t(item.key)}
              </button>
            );
          })}
        </nav>
      </aside>

      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-surface-line bg-void/88 backdrop-blur-xl lg:hidden">
        {navItems.map((item) => {
          const active = item.id === currentView;
          return (
            <button
              key={item.id}
              className={[
                "min-h-14 border-r border-surface-line px-2 font-sans text-[11px] font-medium uppercase tracking-[0.04em]",
                active ? "text-thermal" : "text-ash"
              ].join(" ")}
              onClick={() => setView(item.id)}
            >
              {t(item.key)}
            </button>
          );
        })}
      </nav>
    </>
  );
}
