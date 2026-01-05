"use client";

import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import styles from "./ThemeToggle.module.scss";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch by only rendering after mount
  useEffect(() => setMounted(true), []);

  if (!mounted) return null;

  const isDark = resolvedTheme === "dark";
  const label = isDark ? "Przełącz na tryb jasny" : "Przełącz na tryb ciemny";

  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={styles.toggleButton}
      aria-label={label}
      title={label}
    >
      <div className={styles.innerWrapper}>
        <span className={styles.icon}>{isDark ? "🌙" : "☀️"}</span>
        <span className={styles.label}>{isDark ? "Ciemny" : "Jasny"}</span>
      </div>
    </button>
  );
}
