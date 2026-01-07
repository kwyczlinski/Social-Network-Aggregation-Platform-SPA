"use client";

import { useState, useMemo } from "react";
import { useChatCtx } from "@/contexts/ChatContext";
import { useUserCtx } from "@/contexts/UserContext";
import { db } from "@/lib/db";
import { ProfilePicture } from "@/components/profile/ProfilePicture";
import { ChatModal } from "./ChatModal";
import styles from "./FriendsSidebar.module.scss";

function MessageIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--color-primary, #007bff)"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="3" y="5" width="18" height="14" rx="4" />
      <polyline points="3 7 12 13 21 7" />
    </svg>
  );
}

function CollapseIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="var(--color-primary, #007bff)"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="15 18 9 12 15 6" />
    </svg>
  );
}

export function FriendsSidebar() {
  const { conversations, openChat, activeFriendId, closeChat } = useChatCtx();
  const { userId } = useUserCtx();
  const [isCollapsed, setIsCollapsed] = useState(true);

  // Global unread logic for the collapsed "bump"
  const hasGlobalUnread = useMemo(() => {
    return conversations.some((conv) => {
      const lastMsg = conv.messages[conv.messages.length - 1];
      return !conv.isRead && lastMsg && lastMsg.senderId !== userId;
    });
  }, [conversations, userId]);

  const sortedConversations = useMemo(() => {
    return [...conversations].sort((a, b) => {
      const timeA = a.messages[a.messages.length - 1]?.timestamp || 0;
      const timeB = b.messages[b.messages.length - 1]?.timestamp || 0;
      return timeB - timeA;
    });
  }, [conversations]);

  const handleFriendClick = (friendId: string) => {
    activeFriendId === friendId ? closeChat() : openChat(friendId);
  };

  return (
    <>
      <aside
        className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ""}`}
      >
        <button
          className={`${styles.toggleBtn} ${
            hasGlobalUnread ? styles.hasUnread : ""
          }`}
          onClick={() => setIsCollapsed(!isCollapsed)}
          aria-label="Toggle Sidebar"
        >
          {isCollapsed ? <MessageIcon /> : <CollapseIcon />}
        </button>
        <div className={styles.innerWrapper}>
          <div className={styles.conversationList}>
            {sortedConversations.map((conv) => {
              const friendId = conv.participantIds.find(
                (id: string) => id !== userId
              );
              const friend = friendId ? db.getUser(friendId) : null;
              if (!friend) return null;
              const lastMsg = conv.messages[conv.messages.length - 1];
              const isUnread =
                !conv.isRead && lastMsg && lastMsg.senderId !== userId;

              return (
                <div
                  key={conv.id}
                  className={`${styles.convItem} ${
                    isUnread ? styles.unread : ""
                  }`}
                  onClick={() => handleFriendClick(friend.id)}
                >
                  <div className={styles.avatarWrapper}>
                    <ProfilePicture user={friend} />
                    {isUnread && <div className={styles.unreadDot} />}
                  </div>
                  <div
                    className={`${styles.info} ${
                      isCollapsed ? styles.hidden : ""
                    }`}
                  >
                    <div className={styles.nameRow}>
                      <span
                        className={styles.name}
                      >{`${friend.name} ${friend.surname}`}</span>
                      <span className={styles.time}>
                        {lastMsg
                          ? new Date(lastMsg.timestamp).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""}
                      </span>
                    </div>
                    <p className={styles.lastMsg}>
                      {lastMsg?.text || "Napisz wiadomość..."}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </aside>
      {activeFriendId && <ChatModal />}
    </>
  );
}
