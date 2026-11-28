import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import type { Lang } from "./data";

export const THEME_KEY = "safia-theme";
type Theme = "light" | "dark";

const media = () => window.matchMedia("(prefers-color-scheme: dark)");

function storedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

function effectiveTheme(): Theme {
  return storedTheme() ?? (media().matches ? "dark" : "light");
}

export function ThemeToggle({ lang }: { lang: Lang }) {
  const [theme, setTheme] = useState<Theme>(effectiveTheme);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    // Follow the system setting until the person picks a theme themselves.
    const list = media();
    const onChange = () => {
      if (!storedTheme()) setTheme(list.matches ? "dark" : "light");
    };
    list.addEventListener("change", onChange);
    return () => list.removeEventListener("change", onChange);
  }, []);
  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* storage unavailable: the choice lasts for this page only */
    }
    setTheme(next);
  }
  const label =
    theme === "dark"
      ? lang === "ru"
        ? "Светлая тема"
        : "Yorug‘ mavzu"
      : lang === "ru"
        ? "Тёмная тема"
        : "Qorong‘i mavzu";
  return (
    <button
      className="theme-toggle"
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
    </button>
  );
}
