"use client";

import { useUserCtx } from "@/contexts/UserContext";
import Link from "next/link";
import { ThemeToggle } from "./ThemeToggle";
import { useState, useRef, useEffect } from "react";

export function ProfileButton() {
  const { userId, logout } = useUserCtx();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleGlobalClick = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleGlobalClick);
    return () => document.removeEventListener("mousedown", handleGlobalClick);
  }, [open]);

  return (
    <div className="relative" ref={menuRef}>
      <button onClick={() => setOpen((v) => !v)} type="button">
        👤
      </button>

      {open && (
        <div>
          <Link href={`/profile/${userId}`} onClick={() => setOpen(false)}>
            View profile
          </Link>

          <ThemeToggle />

          <button
            onClick={() => {
              logout();
              setOpen(false);
            }}
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
