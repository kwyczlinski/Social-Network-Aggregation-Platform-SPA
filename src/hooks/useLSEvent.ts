import { useEffect } from "react";
import {
  NOTIF_EVENT_KEY,
  CONVERSATIONS_EVENT_KEY,
  POST_BLOCKED_KEY,
  USER_BLOCKED_KEY,
  SOCIAL_EVENT_CHANGE_KEY,
} from "@/lib/constans";

export function useLSEvent(
  type: "notif" | "chat" | "postBlocked" | "userBlocked" | "eventChange",
  callback: (data?: any) => void
) {
  useEffect(() => {
    const eventKeys = {
      notif: NOTIF_EVENT_KEY,
      chat: CONVERSATIONS_EVENT_KEY,
      postBlocked: POST_BLOCKED_KEY,
      userBlocked: USER_BLOCKED_KEY,
      eventChange: SOCIAL_EVENT_CHANGE_KEY,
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
