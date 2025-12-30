import { useEffect } from "react";

export function useLSEvent(type: "notif" | "chat", callback: () => void) {
  useEffect(() => {
    const eventKey =
      type === "notif" ? "storage_notif_event" : "storage_chat_event";

    const handleEvent = (e: StorageEvent | Event) => {
      if (e instanceof StorageEvent) {
        if (e.key === eventKey) callback();
      } else {
        callback();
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
