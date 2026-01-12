import { useEffect, useRef } from "react";
import { useUserCtx } from "@/contexts/UserContext";
import { useChatCtx } from "@/contexts/ChatContext";
import { db } from "@/lib/db";
import { Message } from "@/types";
import styles from "./ChatMessages.module.scss";

export function ChatMessages({ messages }: { messages: Message[] }) {
  const { userId } = useUserCtx();
  const { activeFriendId } = useChatCtx();
  const friend = activeFriendId ? db.getUser(activeFriendId) : null;
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView();
  }, [messages]);

  return (
    <div className={styles.messageList}>
      {messages.map((m) => {
        const isMe = m.senderId === userId;
        return (
          <div
            key={m.id}
            className={`${styles.msgRow} ${
              isMe ? styles.myMsg : styles.theirMsg
            }`}
          >
            {!isMe && <span className={styles.senderName}>{friend?.name}</span>}
            <div className={styles.bubble}>{m.text}</div>
            <span className={styles.time}>
              {new Date(m.timestamp).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </span>
          </div>
        );
      })}
      <div ref={scrollRef} />
    </div>
  );
}
