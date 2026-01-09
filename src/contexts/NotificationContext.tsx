"use client";
import {
  createContext,
  useEffect,
  useState,
  ReactNode,
  use,
  useCallback,
} from "react";
import { db } from "@/lib/db";
import { Notification } from "@/types";
import { useUserCtx } from "@/contexts/UserContext";
import { useLSEvent } from "@/hooks/useLSEvent"; // Zakładając taką ścieżkę

type NotifContextType = {
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (id: string) => void;
};

const NotifContext = createContext<NotifContextType | null>(null);

export function NotifProvider({ children }: { children: ReactNode }) {
  const { session_token } = useUserCtx();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const loadNotifications = useCallback(() => {
    if (!session_token) {
      setNotifications([]);
      return;
    }

    const userNotifs = db.getUnreadNotifications(session_token);
    // dodawanie nowych powiadomień przy zachowaniu przehcowywanych lokalnie już odczytanych
    setNotifications((prev: Notification[]) => {
      const map = new Map(userNotifs.map((n) => [n.id, n]));
      prev.forEach((n) => {
        if (!map.has(n.id)) map.set(n.id, n);
      });

      return Array.from(map.values()).toSorted(
        (a, b) => b.createdAt - a.createdAt
      );
    });
  }, [session_token]);

  useLSEvent("notif", loadNotifications);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markAsRead = (notifId: string) => {
    const updatedNotifs = notifications.map((notif: Notification) =>
      notif.id !== notifId ? notif : { ...notif, isRead: true }
    );
    setNotifications(updatedNotifs);

    db.deleteNotification(notifId);
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <NotifContext.Provider value={{ notifications, unreadCount, markAsRead }}>
      {children}
    </NotifContext.Provider>
  );
}

export function useNotifCtx() {
  const ctx = use(NotifContext);
  if (!ctx) throw new Error("useNotifCtx must be used within a NotifProvider");
  return ctx;
}
