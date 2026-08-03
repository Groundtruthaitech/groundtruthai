import { useLanguage } from "../i18n/LanguageContext";
import { LanguageToggle } from "./LanguageToggle";

export function AppHeader() {
  const { t } = useLanguage();

  return (
    <header className="gt-glow-border fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-surface-line bg-void/90 px-3 backdrop-blur-xl lg:px-6">
      <div className="flex min-w-0 items-center gap-4">
        <LanguageToggle />
        <div className="hidden min-w-0 lg:block">
          <div className="tracked-label">{t("app.org")}</div>
          <div className="mt-1 truncate font-sans text-[13px] font-medium uppercase tracking-[0.04em] text-bone">
            {t("app.name")}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="hidden border border-signal/50 bg-signal/10 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-signal sm:inline-block">
          {t("app.demo")}
        </span>
        <a className="command-button" href="https://groundtruthai.tech" target="_blank" rel="noreferrer">
          groundtruthai.tech
        </a>
      </div>
    </header>
  );
}
