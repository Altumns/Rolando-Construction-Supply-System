"use client";

import * as React from "react";
import { Globe, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type Language = "en" | "ph";

const languages: Record<Language, { label: string; nativeLabel: string; flag: string }> = {
  en: { label: "English", nativeLabel: "English", flag: "🇺🇸" },
  ph: { label: "Filipino", nativeLabel: "Filipino", flag: "🇵🇭" },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const LanguageContext = React.createContext<LanguageContextType | null>(null);

// In-memory cache for loaded translations
let phTranslationsCache: Record<string, string> | null = null;
let phTranslationsPromise: Promise<Record<string, string>> | null = null;

/**
 * Load Filipino translations from JSON file
 * Only loads once and caches the result
 */
async function loadPhTranslations(): Promise<Record<string, string>> {
  if (phTranslationsCache) return phTranslationsCache;

  if (!phTranslationsPromise) {
    phTranslationsPromise = fetch("/locales/ph.json")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load translations");
        return res.json();
      })
      .then((data) => {
        phTranslationsCache = data;
        return data;
      })
      .catch((err) => {
        console.warn("Failed to load Filipino translations:", err);
        phTranslationsCache = {};
        return {};
      });
  }

  return phTranslationsPromise;
}

function getTranslation(key: string, language: Language, translations: Record<string, string>): string {
  if (language !== "ph") return key;
  return translations[key] || key;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = React.useState<Language>(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("preferredLanguage") as Language) || "en";
    }
    return "en";
  });

  const [phTranslations, setPhTranslations] = React.useState<Record<string, string>>({});
  const [translationsLoaded, setTranslationsLoaded] = React.useState(false);

  // Load translations when language changes to Filipino
  React.useEffect(() => {
    if (language === "ph" && !translationsLoaded) {
      loadPhTranslations().then((translations) => {
        setPhTranslations(translations);
        setTranslationsLoaded(true);
      });
    } else if (language !== "ph") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTranslationsLoaded(true); // No translations needed for English
    }
  }, [language, translationsLoaded]);

  React.useEffect(() => {
    localStorage.setItem("preferredLanguage", language);
    document.documentElement.lang = language;
  }, [language]);

  const t = React.useCallback(
    (key: string, params?: Record<string, string | number>) => {
      let translation = getTranslation(key, language, phTranslations);

      // Replace parameters
      if (params) {
        Object.entries(params).forEach(([key, value]) => {
          translation = translation.replace(new RegExp(`\\{${key}\\}`, "g"), String(value));
        });
      }

      return translation;
    },
    [language, phTranslations]
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = React.useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}

export function LanguageToggle({ className }: { className?: string }) {
  const { language, setLanguage } = useLanguage();
  const mountedRef = React.useRef(false);
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    mountedRef.current = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  // During SSR and before hydration, show nothing (or a placeholder)
  // After hydration, show the actual language
  const displayLanguage = mounted ? language : "en";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className={cn("gap-1", className)}>
          <Globe className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{languages[displayLanguage].label}</span>
          <ChevronDown className="h-4 w-4" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-40">
        {Object.entries(languages).map(([code, { label, nativeLabel, flag }]) => (
          <DropdownMenuItem
            key={code}
            onSelect={() => setLanguage(code as Language)}
            className={cn("flex items-center gap-2", language === code && "bg-accent")}
          >
            <span>{flag}</span>
            <span className="flex-1">{label}</span>
            <span className="text-xs text-muted-foreground">{nativeLabel}</span>
            {language === code && <span className="text-primary">✓</span>}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Translated text component
 */
export function TranslatedText({ key, params, className }: { key: string; params?: Record<string, string | number>; className?: string }) {
  const { t } = useLanguage();
  return <span className={className}>{t(key, params)}</span>;
}