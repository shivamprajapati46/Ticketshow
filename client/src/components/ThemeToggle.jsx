import React, { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "lucide-react";

const STORAGE_KEY = "theme";

const readTheme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");

const ThemeToggle = () => {
  const [theme, setTheme] = useState(readTheme);
  const nextTheme = theme === "light" ? "dark" : "light";

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  // Follow the device setting until the person picks a theme themselves.
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const followDevice = (event) => {
      let saved = null;
      try {
        saved = localStorage.getItem(STORAGE_KEY);
      } catch {
        // storage blocked: keep following the device
      }
      if (!saved) setTheme(event.matches ? "light" : "dark");
    };
    media.addEventListener("change", followDevice);
    return () => media.removeEventListener("change", followDevice);
  }, []);

  const toggle = () => {
    setTheme(nextTheme);
    try {
      localStorage.setItem(STORAGE_KEY, nextTheme);
    } catch {
      // storage blocked: the choice lasts for this visit only
    }
  };

  const Icon = theme === "light" ? MoonIcon : SunIcon;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${nextTheme} theme`}
      title={`Switch to ${nextTheme} theme`}
      className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 hover:border-white/40 flex items-center justify-center text-gray-200 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-beam"
    >
      <Icon className="w-4 h-4" aria-hidden="true" />
    </button>
  );
};

export default ThemeToggle;
