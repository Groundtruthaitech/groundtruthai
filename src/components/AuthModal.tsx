import { useState, type FormEvent, type ReactNode } from "react";
import { useLanguage } from "../i18n/LanguageContext";
import { authProvider } from "../lib/authProvider";
import { useMissionStore } from "../store/useMissionStore";
import { LtrData } from "./LtrData";

export type AuthMode = "login" | "signup";

export function AuthModal({
  mode,
  onClose,
  onModeChange
}: {
  mode: AuthMode;
  onClose: () => void;
  onModeChange: (mode: AuthMode) => void;
}) {
  const { t } = useLanguage();
  const setAuthSession = useMissionStore((state) => state.setAuthSession);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const validation = validateAuthForm(mode, email, password, confirmPassword, t);
    if (validation) {
      setError(validation);
      return;
    }

    try {
      setBusy(true);
      setError(null);
      const user =
        mode === "login"
          ? await authProvider.login(email, password)
          : await authProvider.signup(email, password);
      setAuthSession(user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? t("auth.invalidCredentials") : t("auth.invalidCredentials"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-void/82 p-4 backdrop-blur-md">
      <section className="panel panel-cut w-full max-w-md border-signal/60 p-5 shadow-signal">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="tracked-label text-signal">{mode === "login" ? t("auth.login") : t("auth.signup")}</div>
            <h2 className="section-title mt-2">{mode === "login" ? t("auth.loginTitle") : t("auth.signupTitle")}</h2>
          </div>
          <button type="button" className="command-button px-3" onClick={onClose}>
            {t("common.cancel")}
          </button>
        </div>

        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <Field label={t("auth.email")}>
            <input
              type="email"
              autoComplete="email"
              value={email}
              className="input-control"
              onChange={(event) => setEmail(event.target.value)}
            />
          </Field>
          <Field label={t("auth.password")}>
            <input
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              className="input-control"
              onChange={(event) => setPassword(event.target.value)}
            />
          </Field>
          {mode === "signup" && (
            <Field label={t("auth.confirmPassword")}>
              <input
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                className="input-control"
                onChange={(event) => setConfirmPassword(event.target.value)}
              />
            </Field>
          )}

          {error && <div className="border border-alert/70 bg-alert/10 p-3 font-mono text-[11px] uppercase tracking-[0.08em] text-alert">{error}</div>}

          <button type="submit" className="command-button w-full justify-center" disabled={busy}>
            {busy ? "..." : mode === "login" ? t("auth.submitLogin") : t("auth.submitSignup")}
          </button>
        </form>

        <div className="mt-4 flex items-center justify-between gap-4">
          <p className="micro-caption max-w-[230px]">{t("auth.finePrint")}</p>
          <button
            type="button"
            className="font-mono text-[11px] uppercase tracking-[0.08em] text-signal hover:text-bone"
            onClick={() => {
              setError(null);
              onModeChange(mode === "login" ? "signup" : "login");
            }}
          >
            {mode === "login" ? t("auth.switchSignup") : t("auth.switchLogin")}
          </button>
        </div>

        {mode === "signup" && (
          <p className="micro-caption mt-4">
            Demo identity: <LtrData>{email || "operator@example.com"}</LtrData>
          </p>
        )}
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="tracked-label">{label}</span>
      <span className="mt-2 block">{children}</span>
    </label>
  );
}

function validateAuthForm(
  mode: AuthMode,
  email: string,
  password: string,
  confirmPassword: string,
  t: (key: string) => string
) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return t("auth.validationEmail");
  if (password.length < 8) return t("auth.validationPassword");
  if (mode === "signup" && password !== confirmPassword) return t("auth.validationMatch");
  return null;
}
