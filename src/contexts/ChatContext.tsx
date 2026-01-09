"use client";

import { createContext, useEffect, useState, use } from "react";
import { useUserCtx } from "@/contexts/UserContext";
import { useLSEvent } from "@/hooks/useLSEvent";
import { db } from "@/lib/db";
import { createConversationId } from "@/lib/utils";
import { Conversation, Message } from "@/types";

type ChatContextType = {
  conversations: Conversation[];
  send: (friendId: string, text: string) => void;
  //   sending: boolean;
  success: boolean;
  activeFriendId: string | null;
  openChat: (friendId: string) => void;
  closeChat: () => void;
};

const ChatContext = createContext<ChatContextType | null>(null);

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { session_token, userId } = useUserCtx();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [success, setSuccess] = useState<boolean>(false);
  const [activeFriendId, setActiveFriendId] = useState<string | null>(null);

  useEffect(() => {
    setConversations([]);
    setActiveFriendId(null);

    if (!session_token || !userId) return;

    const user = db.getUser(userId);
    const friendIds = user?.friendIds || [];
    const existingConvs = db.getConversations(session_token) || [];

    const fullChatList: Conversation[] = friendIds.map((fId: string) => {
      const found = existingConvs.find((c: Conversation) =>
        c.participantIds.includes(fId)
      );
      return (
        found || {
          id: createConversationId(userId, fId),
          participantIds: [userId, fId],
          messages: [],
          isRead: true,
        }
      );
    });

    setConversations(fullChatList);
  }, [session_token, userId]);

  // aktualizacja wiadomości w czacie
  useLSEvent(
    "chat",
    (payload: { conversationId: string; message: Message }) => {
      setConversations((prev) =>
        prev.map((c) => {
          if (c.id === payload.conversationId) {
            const shouldBeRead =
              payload.message.senderId === userId ||
              activeFriendId === payload.message.senderId;
            return {
              ...c,
              messages: [...c.messages, payload.message],
              isRead: shouldBeRead,
            };
          }
          return c;
        })
      );
    }
  );

  useEffect(() => {
    if (activeFriendId && session_token && userId) {
      const currentConv = conversations.find((c) =>
        c.participantIds.includes(activeFriendId)
      );

      // czat nie odczytany gdy status isRead = false i ostatnia wiadomość od znajomego
      const lastMsg = currentConv?.messages[currentConv.messages.length - 1];
      if (currentConv && !currentConv.isRead && lastMsg?.senderId !== userId) {
        db.markConversationRead(session_token, currentConv.id);

        setConversations((prev) =>
          prev.map((c) =>
            c.id === currentConv.id ? { ...c, isRead: true } : c
          )
        );
      }
    }
  }, [conversations, activeFriendId, session_token, userId]);

  const send = (friendId: string, text: string) => {
    if (!session_token || !userId) return;

    const conv = db.getConversation(session_token, friendId);

    if (conv) {
      const ok = db.sendMessage({
        session_token,
        conversationId: conv.id,
        text,
      });

      if (ok) {
        const newMessage: Message = {
          id: Date.now().toString(), // localne ID wiadomości
          senderId: userId,
          text,
          timestamp: Date.now(),
        };

        setConversations((prev) =>
          prev.map((c) =>
            c.id === conv.id
              ? { ...c, messages: [...c.messages, newMessage], isRead: true }
              : c
          )
        );
        setSuccess(true);
      }
    }
  };

  const openChat = (friendId: string) => {
    setActiveFriendId(friendId);

    if (session_token && userId) {
      const conv = conversations.find((c) =>
        c.participantIds.includes(friendId)
      );

      // jeżeli konwersacja nie istnieje lokalnie, to utworzmy jej id
      // nie powinna wystąpić taka sytuacja
      const convId = conv ? conv.id : createConversationId(userId, friendId);

      // po otwarciu konwersacji jeżeli ostatnią wiadomość wysłał znajomy
      //  oznaczamy ją jako odczytaną lokalnie i w db
      const lastMsg = conv?.messages[conv.messages.length - 1];
      if (lastMsg && lastMsg.senderId !== userId) {
        db.markConversationRead(session_token, convId);
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, isRead: true } : c))
        );
      }
    }
  };

  const closeChat = () => {
    setActiveFriendId(null);
  };

  return (
    <ChatContext.Provider
      value={{
        conversations,
        send,
        success,
        activeFriendId,
        openChat,
        closeChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}

export function useChatCtx() {
  const context = use(ChatContext);
  if (!context) {
    throw new Error("useChatCtx must be used within a ChatProvider");
  }
  return context;
}
