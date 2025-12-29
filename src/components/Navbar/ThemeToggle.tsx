// "use client";

// import { useTheme } from "next-themes";

// export function DarkModeButton() {
//   const { isDarkMode, toggleDarkMode } = useDarkModeCtx();

//   return <button onClick={toggleDarkMode}>{isDarkMode ? "🌙" : "☀️"}</button>;
// }
"use client";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch by only rendering after mount
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return (
    <button
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      {resolvedTheme === "dark" ? "🌙 Dark" : "☀️ Light"}
    </button>
  );
}
