"use client";

import { ToastContainer as ToastifyContainer, Flip } from "react-toastify";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import "react-toastify/dist/ReactToastify.css"; // Ensure base styles are loaded

export function ToastContainer() {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <ToastifyContainer
      position="top-center"
      autoClose={1000}
      limit={3}
      hideProgressBar={false}
      newestOnTop={false}
      closeOnClick
      rtl={false}
      pauseOnFocusLoss
      theme={resolvedTheme === "dark" ? "dark" : "light"}
      transition={Flip}
      toastClassName="custom-toast-style"
    />
  );
}
