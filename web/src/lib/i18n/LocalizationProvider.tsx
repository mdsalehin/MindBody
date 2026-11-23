import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { blocksClient } from "../blocks/client";
import { defaultDictionary } from "./dictionary";
import type { TranslationKey } from "./dictionary";
import { bnDictionary } from "./dictionary.bn";
import { format } from "./format";
import type { TranslationVars } from "./format";
import { usableCloudText } from "./format";

type Dictionary = Record<string, string>;
export type LocalizationLanguage = { code: string; isDefault: boolean; name: string };
type LocalizationValue = {
  language: string;
  languages: LocalizationLanguage[];
  setLanguage: (language: string) => void;
  /** t(key), t(key, fallback), t(key, vars) or t(key, fallback, vars). */
  t: (key: TranslationKey, fallbackOrVars?: string | TranslationVars, vars?: TranslationVars) => string;
};

const LocalizationContext = createContext<LocalizationValue | undefined>(undefined);
const LANGUAGE_KEY = "blocks-app:language";
// One module per screen would keep the initial payload small, but this
// starter only ships Profile -- add module names here as you add pages.
const MODULES = ["common"];

// The app offers English (default) and Bangla only, whatever else the tenant
// has configured. `code` is used until the tenant's language list arrives.
const SUPPORTED = [
  { prefix: "en", code: "en-US", name: "English" },
  { prefix: "bn", code: "bn-BD", name: "বাংলা" }
];

function localDictionary(language: string): Partial<Dictionary> {
  return language.toLowerCase().startsWith("bn") ? bnDictionary : {};
}

function normalizeLanguage(raw: Record<string, unknown>): LocalizationLanguage {
  const code = raw.languageCode ?? raw.code ?? raw.culture ?? "en";
  const name = raw.languageName ?? raw.displayName ?? raw.name ?? String(code);
  return { code: String(code), isDefault: Boolean(raw.isDefault), name: String(name) };
}

export function LocalizationProvider({ children }: { children: ReactNode }) {
  const [languageOverride, setLanguageOverride] = useState(() => localStorage.getItem(LANGUAGE_KEY) ?? "");

  const languagesQuery = useQuery({
    queryFn: () => blocksClient.localization.languages(),
    queryKey: ["i18n", "languages"],
    staleTime: 5 * 60_000
  });

  // Match the tenant's codes (en-US, bn-BD) so cloud translations resolve;
  // other tenant languages (e.g. German) are never offered.
  const languages = useMemo(() => {
    const tenant = (languagesQuery.data ?? []).map(normalizeLanguage);
    return SUPPORTED.map((entry) => {
      const match = tenant.find((language) => language.code.toLowerCase().startsWith(entry.prefix));
      return { code: match?.code ?? entry.code, isDefault: match?.isDefault ?? false, name: entry.name };
    });
  }, [languagesQuery.data]);
  // English unless the tenant marks Bangla as its default.
  const defaultLanguage = languages.find((entry) => entry.isDefault)?.code ?? languages[0]?.code ?? "en-US";
  // A saved choice is mapped onto the offered codes; anything else (an old
  // "de-DE" pick, say) falls back to the default.
  const savedPrefix = languageOverride.slice(0, 2).toLowerCase();
  const language = languages.find((entry) => savedPrefix && entry.code.toLowerCase().startsWith(savedPrefix))?.code ?? defaultLanguage;

  function setLanguage(next: string) {
    localStorage.setItem(LANGUAGE_KEY, next);
    setLanguageOverride(next);
  }

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  // One cached query per module for the active language -- TanStack Query
  // dedupes/caches by queryKey, so switching languages (or remounting) never
  // re-fetches a (language, module) pair that's already in cache.
  const moduleQueries = useQueries({
    queries: MODULES.map((moduleName) => ({
      queryFn: () => blocksClient.localization.translations(moduleName, language),
      queryKey: ["i18n", "translations", language, moduleName],
      staleTime: 5 * 60_000
    }))
  });

  const cloudDictionary = useMemo<Dictionary>(() => {
    const merged: Dictionary = {};
    moduleQueries.forEach((query, index) => {
      const moduleName = MODULES[index];
      for (const [key, value] of Object.entries(query.data ?? {})) {
        const appKey = moduleName === "common" && key in defaultDictionary ? key : `${moduleName}.${key}`;
        merged[appKey] = value;
      }
    });
    return merged;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleQueries.map((query) => query.dataUpdatedAt).join()]);

  const value = useMemo<LocalizationValue>(() => {
    const local = localDictionary(language);
    return {
      language,
      languages,
      setLanguage,
      t: (key, fallbackOrVars, vars) => {
        const fallback = typeof fallbackOrVars === "string" ? fallbackOrVars : undefined;
        const values = typeof fallbackOrVars === "object" ? fallbackOrVars : vars;
        const text = usableCloudText(cloudDictionary[key]) ?? local[key] ?? defaultDictionary[key] ?? fallback ?? key;
        return values ? format(text, values) : text;
      }
    };
  }, [cloudDictionary, language, languages]);

  return <LocalizationContext.Provider value={value}>{children}</LocalizationContext.Provider>;
}

export function useT() {
  const context = useContext(LocalizationContext);
  if (!context) throw new Error("useT must be used within LocalizationProvider");
  return context;
}
