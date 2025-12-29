"use client";
import { createContext, useEffect, useState, ReactNode, use } from "react";
import { db } from "@/lib/db";
import { Notification } from "@/types/types";
import { useUserCtx } from "@/contexts/UserContext";
import { UNDERSCORE_NOT_FOUND_ROUTE } from "next/dist/shared/lib/entry-constants";

type NotifContextType = {
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
};

const NotifContext = createContext<NotifContextType | null>(null);

export function NotifProvider({ children }: { children: ReactNode }) {
  const { session_token } = useUserCtx();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const loadNotifications = () => {
    if (!session_token) return setNotifications([]);
    const userNotifs = db.getUserNotifications(session_token);

    setNotifications((prev: Notification[]) => {
      const map = new Map(userNotifs.map((n) => [n.id, n]));

      prev.forEach((n) => map.set(n.id, n));

      return Array.from(map.values()).toSorted(
        (a, b) => b.createdAt - a.createdAt
      );
    });
  };

  useEffect(() => {
    loadNotifications();
    window.addEventListener("notifications_updated", loadNotifications);
    return () =>
      window.removeEventListener("notifications_updated", loadNotifications);
  }, [session_token]);

  const markAsRead = (notifId: string) => {
    console.log(notifId);
    const updatedNotifs = notifications.map((n: Notification) =>
      n.id !== notifId ? n : { ...n, isRead: true }
    );
    setNotifications(updatedNotifs);
    db.deleteNotification(notifId);
  };

  const markAllAsRead = () => {
    if (session_token) db.deleteAllUserNotifications(session_token);
    loadNotifications();
  };

  const unreadCount = notifications.filter(
    (n: Notification) => n.isRead === false
  ).length;

  return (
    <NotifContext.Provider
      value={{ notifications, unreadCount, markAsRead, markAllAsRead }}
    >
      {children}
    </NotifContext.Provider>
  );
}

export function useNotifCtx() {
  const ctx = use(NotifContext);
  if (!ctx) throw new Error("useNotifCtx must be used within a NotifProvider");
  return ctx;
}
