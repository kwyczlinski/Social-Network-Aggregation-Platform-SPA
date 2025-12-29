"use client";

import { ToastContainer as ToastifyContainer, Flip } from "react-toastify";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";

export function ToastContainer() {
  const { resolvedTheme } = useTheme();
  const toastTheme = resolvedTheme === "dark" ? "dark" : "light";
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <ToastifyContainer
      position="top-center"
      autoClose={1500}
      limit={3}
      hideProgressBar={false}
      newestOnTop={false}
      closeOnClick={false}
      rtl={false}
      pauseOnFocusLoss
      draggable
      pauseOnHover
      theme={toastTheme}
      transition={Flip}
    />
  );
}
