import { useEffect, useLayoutEffect, useState } from "react";

export type Theme = "light" | "dark";
const themeKey = "nc-workbench:theme";
const isTheme = (value: unknown): value is Theme =>
  value === "light" || value === "dark";
function readPreference(): Theme | null {
  try {
    const saved = localStorage.getItem(themeKey);
    return isTheme(saved) ? saved : null;
  } catch {
    return null;
  }
}

export function useTheme() {
  const [preference, setPreference] = useState<Theme | null>(readPreference);
  const [system, setSystem] = useState<Theme>(() =>
    matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
  );
  const theme = preference ?? system;

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#0a0a0a" : "#ffffff");
  }, [theme]);

  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => setSystem(media.matches ? "dark" : "light");
    const onStorage = (event: StorageEvent) => {
      if (event.key === themeKey || event.key === null)
        setPreference(readPreference());
    };
    media.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setPreference(next);
    try {
      localStorage.setItem(themeKey, next);
    } catch {
      /* Switching still works when storage is blocked. */
    }
  };
  return { theme, toggleTheme };
}
