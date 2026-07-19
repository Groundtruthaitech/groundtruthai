import { useLanguage, type Language } from "../i18n/LanguageContext";

const options: Array<{ language: Language; label: string }> = [
  { language: "en", label: "EN" },
  { language: "ar", label: "AR" }
];

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="flex overflow-hidden border border-signal/50 bg-void/80 shadow-signal">
      {options.map((option) => {
        const active = option.language === language;
        return (
          <button
            key={option.language}
            type="button"
            className={[
              "px-3 py-2 font-mono text-[11px] font-semibold tracking-[0.12em] transition",
              active ? "bg-signal text-void" : "text-signal hover:bg-signal/10"
            ].join(" ")}
            onClick={() => setLanguage(option.language)}
            aria-pressed={active}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
