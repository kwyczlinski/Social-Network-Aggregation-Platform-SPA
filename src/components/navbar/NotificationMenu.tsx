"use client";

import { useState, useRef } from "react";
import { useNotifCtx } from "@/contexts/NotificationContext";
import { useOutsideClick } from "@/hooks/useOutsideClick";
import { NotificationItem } from "@/components/navbar/NotificationItem";
import styles from "./NotificationMenu.module.scss";

export function NotificationMenu() {
  const { notifications, unreadCount, markAsRead } = useNotifCtx();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useOutsideClick(menuRef, () => setIsOpen(false), isOpen);

  return (
    <div className={styles.container} ref={menuRef}>
      <button
        onClick={() => setIsOpen((open) => !open)}
        className={styles.trigger}
        aria-label="Notifications"
      >
        <span className={styles.icon}>🔔</span>
        {unreadCount > 0 && <span className={styles.badge}>{unreadCount}</span>}
      </button>

      {isOpen && (
        <div className={styles.dropdown}>
          <div className={styles.scrollArea}>
            {notifications.length === 0 ? (
              <p className={styles.emptyText}>No new notifications</p>
            ) : (
              notifications.map((n) => (
                <NotificationItem
                  key={n.id}
                  notification={n}
                  markAsRead={markAsRead}
                />
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
