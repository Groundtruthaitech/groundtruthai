import { useState } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import { authProvider } from "../lib/authProvider";
import { useMissionStore } from "../store/useMissionStore";
import { AuthModal, type AuthMode } from "./AuthModal";
import { LanguageToggle } from "./LanguageToggle";
import { LtrData } from "./LtrData";

export function AppHeader() {
  const { t } = useLanguage();
  const user = useMissionStore((state) => state.user);
  const setAuthSession = useMissionStore((state) => state.setAuthSession);
  const [modalMode, setModalMode] = useState<AuthMode | null>(null);

  async function handleLogout() {
    await authProvider.logout();
    setAuthSession(null);
  }

  return (
    <>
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
          {user ? (
            <>
              <div className="hidden text-right sm:block">
                <div className="tracked-label text-signal">{t("auth.signedIn")}</div>
                <div className="micro-caption"><LtrData>{user.email}</LtrData></div>
              </div>
              <button type="button" className="command-button" onClick={handleLogout}>
                {t("auth.logout")}
              </button>
            </>
          ) : (
            <>
              <button type="button" className="command-button" onClick={() => setModalMode("login")}>
                {t("auth.login")}
              </button>
              <button type="button" className="danger-button" onClick={() => setModalMode("signup")}>
                {t("auth.signup")}
              </button>
            </>
          )}
        </div>
      </header>

      {modalMode && (
        <AuthModal
          mode={modalMode}
          onClose={() => setModalMode(null)}
          onModeChange={setModalMode}
        />
      )}
    </>
  );
}
