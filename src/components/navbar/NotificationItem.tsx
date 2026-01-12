"use client";

import { Notification } from "@/types";
import { useRef } from "react";
import Link from "next/link";
import styles from "./NotificationItem.module.scss";

interface NotificationItemProps {
  notification: Notification;
  markAsRead: (id: string) => void;
}

export function NotificationItem({
  notification,
  markAsRead,
}: NotificationItemProps) {
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const readRef = useRef<boolean>(false);

  const markReadIfUnread = () => {
    if (!notification.isRead) {
      markAsRead(notification.id);
    }
  };

  const handleMouseEnter = () => {
    if (!notification.isRead) {
      timerRef.current = setTimeout(() => {
        readRef.current = true;
      }, 200);
    }
  };

  const handleMouseLeave = () => {
    if (timerRef.current) {
      readRef.current && markAsRead(notification.id);
      clearTimeout(timerRef.current);
      readRef.current = false;
      timerRef.current = null;
    }
  };

  const isRelationChange =
    (notification.type === "FRIEND" || notification.type === "FOLLOW") &&
    notification.senderId;

  const content = <span>{notification.message}</span>;

  if (isRelationChange) {
    return (
      <Link
        href={`/profile/${notification.senderId}`}
        className={`${styles.notificationItem} ${
          notification.isRead ? styles.read : styles.unread
        }`}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={markReadIfUnread}
        tabIndex={0}
        role="button"
        aria-label={
          notification.isRead
            ? "Read notification (click to view sender profile)"
            : "Unread notification (click to view sender profile)"
        }
        prefetch={false}
      >
        {content}
      </Link>
    );
  }

  return (
    <div
      className={`${styles.notificationItem} ${
        notification.isRead ? styles.read : styles.unread
      }`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onClick={markReadIfUnread}
      tabIndex={0}
      role="button"
      aria-label={
        notification.isRead ? "Read notification" : "Unread notification"
      }
    >
      {notification.message}
    </div>
  );
}
