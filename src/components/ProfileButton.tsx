"use client";

import { useUserCtx } from "@/contexts/UserContext";
import Link from "next/link";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useState, useRef } from "react";
import styles from "./ProfileButton.module.scss";
import { useOutsideClick } from "@/hooks/useOutsideClick";

export function ProfileButton() {
  const { userId, logout } = useUserCtx();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useOutsideClick(
    menuRef,
    () => {
      if (open) setOpen(false);
    },
    open === true
  );

  return (
    <div className={styles.container} ref={menuRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        type="button"
        className={styles.trigger}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label="Otwórz menu profilu"
      >
        <span style={{ fontSize: "1.125rem" }}>👤</span>
      </button>

      {open && (
        <div className={styles.dropdown}>
          <Link
            href={`/profile/${userId}`}
            onClick={() => setOpen(false)}
            className={styles.menuItem}
          >
            Zobacz profil
          </Link>

          <div style={{ width: "100%" }}>
            <ThemeToggle />
          </div>

          <button
            onClick={() => {
              logout();
              setOpen(false);
            }}
            className={styles.logoutButton}
          >
            Wyloguj się
          </button>
        </div>
      )}
    </div>
  );
}
