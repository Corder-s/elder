"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";

type ThemeMode = "light" | "dark";
export type UiLanguage = "en" | "hi";

interface ThemeContextValue {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  language: UiLanguage;
  setLanguage: (lang: UiLanguage) => void;
  reducedMotion: boolean;
  setReducedMotion: (v: boolean) => void;
  isBackgrounded: boolean;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [language, setLanguageState] = useState<UiLanguage>("en");
  const [reducedMotion, setReducedMotionState] = useState(false);
  const [isBackgrounded, setIsBackgrounded] = useState(false);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("eldercare_theme") as ThemeMode | null;
      const savedLang = localStorage.getItem("eldercare_lang") as UiLanguage | null;
      const savedMotion = localStorage.getItem("eldercare_reduced_motion") === "true";

      if (savedTheme === "dark" || savedTheme === "light") {
        setThemeState(savedTheme);
        document.documentElement.classList.toggle("dark", savedTheme === "dark");
      }
      if (savedLang === "en" || savedLang === "hi") {
        setLanguageState(savedLang);
      }
      if (savedMotion) {
        setReducedMotionState(true);
        document.documentElement.classList.add("reduced-motion");
      }
    } catch {
      // Ignore storage unavailable errors
    }

    const handleVisibility = () => {
      const hidden = typeof document !== "undefined" && document.visibilityState === "hidden";
      setIsBackgrounded(hidden);
      document.documentElement.classList.toggle("app-backgrounded", hidden);
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  const setTheme = (t: ThemeMode) => {
    setThemeState(t);
    document.documentElement.classList.toggle("dark", t === "dark");
    try {
      localStorage.setItem("eldercare_theme", t);
    } catch {}
  };

  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");

  const setLanguage = (lang: UiLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem("eldercare_lang", lang);
    } catch {}
  };

  const setReducedMotion = (v: boolean) => {
    setReducedMotionState(v);
    document.documentElement.classList.toggle("reduced-motion", v);
    try {
      localStorage.setItem("eldercare_reduced_motion", String(v));
    } catch {}
  };

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        language,
        setLanguage,
        reducedMotion,
        setReducedMotion,
        isBackgrounded,
      }}
    >
      <MotionConfig reducedMotion={reducedMotion || isBackgrounded ? "always" : "user"}>
        {children}
      </MotionConfig>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used inside ThemeProvider");
  }
  return ctx;
}
