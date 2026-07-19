import { useLanguage } from "../i18n/LanguageContext";

export function DemoBadge() {
  const { dir, t } = useLanguage();

  return (
    <div
      className={[
        "fixed bottom-20 right-4 z-50 border border-thermal/70 bg-surface/88 px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-thermal shadow-thermal backdrop-blur-md lg:bottom-6",
        dir === "rtl" ? "lg:right-72" : "lg:left-72 lg:right-auto"
      ].join(" ")}
    >
      {t("app.demo")}
    </div>
  );
}
