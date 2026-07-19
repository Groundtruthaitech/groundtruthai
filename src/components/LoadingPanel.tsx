import { useLanguage } from "../i18n/LanguageContext";

export function LoadingPanel({ label }: { label: string }) {
  const { t } = useLanguage();

  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="panel panel-cut relative overflow-hidden px-8 py-6 text-center">
        <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-signal/20 to-transparent animate-scan" />
        <div className="tracked-label">{t("common.loadingLabel")}</div>
        <div className="section-title mt-4">
          {label}
        </div>
      </div>
    </div>
  );
}
