import { useEffect } from "react";

export function useLSEvent(
  type: "notif" | "chat" | "postBlocked" | "userBlocked" | "eventChange",
  callback: (data?: any) => void
) {
  useEffect(() => {
    const eventKeys = {
      notif: "storage_notif_event",
      chat: "storage_chat_event",
      postBlocked: "storage_post_blocked_event",
      userBlocked: "storage_user_blocked_event",
      eventChange: "storage_social_event_change_event",
    };

    const eventKey = eventKeys[type];

    const handleEvent = (e: StorageEvent | Event) => {
      if (e instanceof StorageEvent) {
        if (e.key === eventKey) {
          try {
            const data = e.newValue ? JSON.parse(e.newValue) : undefined;
            callback(data);
          } catch {
            callback();
          }
        }
      } else {
        const data = (e as CustomEvent).detail;
        callback(data);
      }
    };

    window.addEventListener("storage", handleEvent);
    window.addEventListener(eventKey, handleEvent);

    return () => {
      window.removeEventListener("storage", handleEvent);
      window.removeEventListener(eventKey, handleEvent);
    };
  }, [type, callback]);
}
