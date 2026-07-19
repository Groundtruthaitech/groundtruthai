import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import aboutAr from "../locales/ar/about.json";
import commonAr from "../locales/ar/common.json";
import geospatialAr from "../locales/ar/geospatial.json";
import liveScanAr from "../locales/ar/liveScan.json";
import overviewAr from "../locales/ar/overview.json";
import performanceAr from "../locales/ar/performance.json";
import provenanceAr from "../locales/ar/provenance.json";
import whatThisMeansAr from "../locales/ar/whatThisMeans.json";
import aboutEn from "../locales/en/about.json";
import commonEn from "../locales/en/common.json";
import geospatialEn from "../locales/en/geospatial.json";
import liveScanEn from "../locales/en/liveScan.json";
import overviewEn from "../locales/en/overview.json";
import performanceEn from "../locales/en/performance.json";
import provenanceEn from "../locales/en/provenance.json";
import whatThisMeansEn from "../locales/en/whatThisMeans.json";

export type Language = "en" | "ar";

const en = {
  ...commonEn,
  ...overviewEn,
  ...liveScanEn,
  ...geospatialEn,
  ...performanceEn,
  ...provenanceEn,
  ...aboutEn,
  ...whatThisMeansEn
};

const ar = {
  ...commonAr,
  ...overviewAr,
  ...liveScanAr,
  ...geospatialAr,
  ...performanceAr,
  ...provenanceAr,
  ...aboutAr,
  ...whatThisMeansAr
};

type Dictionary = typeof en;
type TranslationKey = string;

interface LanguageContextValue {
  language: Language;
  dir: "ltr" | "rtl";
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey) => string;
  tList: (key: TranslationKey) => string[];
}

const dictionaries: Record<Language, Dictionary> = { en, ar };
const STORAGE_KEY = "heritage-sentinel-language";

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return stored === "ar" ? "ar" : "en";
  });

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, language);
    document.documentElement.lang = language;
    document.documentElement.dir = language === "ar" ? "rtl" : "ltr";
  }, [language]);

  const value = useMemo<LanguageContextValue>(() => {
    const dict = dictionaries[language];
    return {
      language,
      dir: language === "ar" ? "rtl" : "ltr",
      setLanguage: setLanguageState,
      t: (key) => {
        const value = resolveTranslation(dict, key) ?? resolveTranslation(en, key);
        return typeof value === "string" ? value : key;
      },
      tList: (key) => {
        const value = resolveTranslation(dict, key) ?? resolveTranslation(en, key);
        return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
      }
    };
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return context;
}

function resolveTranslation(dictionary: Dictionary, key: string) {
  return key.split(".").reduce<unknown>((current, part) => {
    if (typeof current !== "object" || current === null) return undefined;
    return (current as Record<string, unknown>)[part];
  }, dictionary);
}
