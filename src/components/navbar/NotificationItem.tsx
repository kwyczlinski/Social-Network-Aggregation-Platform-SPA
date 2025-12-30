import { Notification } from "@/types/types";
import { useRef } from "react";

export function NotificationItem({
  notification,
  markAsRead,
}: {
  notification: Notification;
  markAsRead: (id: string) => void;
}) {
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const handleMouseEnter = () => {
    if (!notification.isRead) {
      timerRef.current = setTimeout(() => {
        markAsRead(notification.id);
      }, 300);
    }
  };

  const handleMouseLeave = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  return (
    <div
      className={notification.isRead ? "read" : "unread"}
      style={{
        opacity: notification.isRead ? 0.5 : 1,
        fontWeight: notification.isRead ? "normal" : "bold",
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {notification.message}
    </div>
  );
}
