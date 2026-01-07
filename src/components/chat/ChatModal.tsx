"use client";

import { useEffect, useRef, useState } from "react";
import { useChatCtx } from "@/contexts/ChatContext";
import { useUserCtx } from "@/contexts/UserContext";
import { db } from "@/lib/db";
import styles from "./ChatModal.module.scss";
import { Message } from "@/types/types";

function ChatMessages({ messages }: { messages: Message[] }) {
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

function ChatInput({ onSend }: { onSend: (text: string) => void }) {
  const [text, setText] = useState("");

  const handleSend = () => {
    if (!text.trim()) return;
    onSend(text);
    setText("");
  };

  return (
    <div className={styles.inputArea}>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleSend()}
        placeholder="Napisz coś..."
      />
      <button
        className={styles.sendBtn}
        onClick={handleSend}
        aria-label="Wyślij"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="22" y1="2" x2="11" y2="13"></line>
          <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
        </svg>
      </button>
    </div>
  );
}

export function ChatModal() {
  const { conversations, activeFriendId, send, closeChat } = useChatCtx();

  // Szukamy konwersacji, która zawiera nas i aktywnego znajomego
  const currentConv = conversations.find((c) =>
    c.participantIds.includes(activeFriendId!)
  );
  const friend = activeFriendId ? db.getUser(activeFriendId) : null;

  if (!activeFriendId || !friend) return null;

  // Używamy currentConv.messages do wyświetlenia listy
  const messages = currentConv ? currentConv.messages : [];

  return (
    <div className={styles.modal}>
      <div className={styles.header}>
        <span>
          {friend.name} {friend.surname}
        </span>
        <button className={styles.closeBtn} onClick={closeChat}>
          ✕
        </button>
      </div>
      <ChatMessages messages={messages} />
      <ChatInput onSend={(text) => send(activeFriendId!, text)} />
    </div>
  );
}
