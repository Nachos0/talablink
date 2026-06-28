"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = theme;
    localStorage.setItem("talablink-theme", theme);
  };

  return (
    <button className="theme-toggle" onClick={toggle} aria-label="تبديل الوضع الفاتح والداكن">
      <Sun className="theme-icon-light" aria-hidden />
      <Moon className="theme-icon-dark" aria-hidden />
    </button>
  );
}
