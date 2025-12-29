"use client";

import { useState, useRef } from "react";
import { useNotifCtx } from "@/contexts/NotificationContext";
import { useOutsideClick } from "@/hooks/useOutsideClick";

export function NotificationMenu() {
  const { notifications, unreadCount, markAsRead } = useNotifCtx();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useOutsideClick(menuRef, () => setIsOpen(false), isOpen);

  return (
    <div className="relative" ref={menuRef}>
      <button onClick={() => setIsOpen(!isOpen)}>
        🔔 {unreadCount > 0 && <span className="badge">{unreadCount}</span>}
      </button>
      {isOpen && (
        <div className="dropdown">
          {notifications.length === 0 ? (
            <p>Brak powiadomień</p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={n.isRead ? "read" : "unread"}
                style={{
                  opacity: n.isRead ? 0.5 : 1,
                  fontWeight: n.isRead ? "normal" : "bold",
                }}
                onMouseEnter={() => {
                  !n.isRead && markAsRead(n.id);
                }}
              >
                {n.message}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
