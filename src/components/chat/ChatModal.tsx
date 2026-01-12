"use client";

import { useEffect, useRef } from "react";
import { useChatCtx } from "@/contexts/ChatContext";
import { ChatMessages } from "@/components/chat/ChatMessages";
import { ChatInput } from "@/components/chat/ChatInput";
import { db } from "@/lib/db";
import styles from "./ChatModal.module.scss";

export function ChatModal() {
  const { conversations, activeFriendId, send, closeChat } = useChatCtx();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [activeFriendId]);

  // szukamy konwersacji, która zawiera nas i aktywnego znajomego
  const currentConv = conversations.find((c) =>
    c.participantIds.includes(activeFriendId!)
  );
  const friend = activeFriendId ? db.getUser(activeFriendId) : null;

  if (!activeFriendId || !friend) return null;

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
      <ChatInput
        onSend={(text) => send(activeFriendId!, text)}
        inputRef={inputRef}
      />
    </div>
  );
}
