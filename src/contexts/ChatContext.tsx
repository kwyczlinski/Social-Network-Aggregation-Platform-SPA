"use client";

import { createContext, useEffect, useState, use } from "react";
import { useUserCtx } from "@/contexts/UserContext";
import { useLSEvent } from "@/hooks/useLSEvent";
import { db } from "@/lib/db";
import { Conversation, Message } from "@/types/types";

// Pomocnicza funkcja (taka sama jak w DB)
const getConvId = (id1: string, id2: string) => [id1, id2].sort().join("_");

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

export const ChatProvider = ({ children }: { children: React.ReactNode }) => {
  const { session_token, userId } = useUserCtx();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  //   const [sending, setSending] = useState<boolean>(false);
  const [success, setSuccess] = useState<boolean>(false);
  const [activeFriendId, setActiveFriendId] = useState<string | null>(null);

  useEffect(() => {
    // 1. Resetuj stan przy każdej zmianie użytkownika, aby uniknąć wycieku danych z poprzedniego konta
    setConversations([]);
    setActiveFriendId(null);

    if (!session_token || !userId) return;

    // 2. Pobierz dane tylko aktualnego użytkownika
    const user = db.getUser(userId);
    const friendIds = user?.friendIds || [];
    const existingConvs = db.getConversations(session_token) || [];

    // 3. Buduj rozmowy wyłącznie na podstawie friendIds aktualnego użytkownika
    const fullChatList: Conversation[] = friendIds.map((fId: string) => {
      const found = existingConvs.find((c: Conversation) =>
        c.participantIds.includes(fId)
      );
      return (
        found || {
          // UŻYJ TEGO SAMEGO GENERATORA ID CO W DB
          id: [userId, fId].sort().join("_"),
          participantIds: [userId, fId],
          messages: [],
          isRead: true,
        }
      );
    });

    setConversations(fullChatList);
  }, [session_token, userId]); // To kluczowe: reaguj na zmianę sesji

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
    // Jeśli mamy otwarty czat i zmieniła się treść rozmowy
    if (activeFriendId && session_token && userId) {
      const currentConv = conversations.find((c) =>
        c.participantIds.includes(activeFriendId)
      );

      // Jeśli rozmowa jest nieprzeczytana, a ostatnia wiadomość jest OD ZNAJOMEGO
      const lastMsg = currentConv?.messages[currentConv.messages.length - 1];
      if (
        currentConv &&
        !currentConv.isRead &&
        lastMsg?.senderId === activeFriendId
      ) {
        db.markConversationRead(session_token, currentConv.id);

        setConversations((prev) =>
          prev.map((c) =>
            c.id === currentConv.id ? { ...c, isRead: true } : c
          )
        );
      }
    }
    // Reaguj na zmiany w wiadomościach (conversations) i zmianę aktywnego czatu
  }, [conversations, activeFriendId, session_token, userId]);

  // Ujednolicona funkcja send
  const send = (friendId: string, text: string) => {
    if (!session_token || !userId) return;

    // 1. DB tworzy/pobiera konwersację (ID będzie takie samo jak nasze wirtualne)
    const conv = db.createConversation(session_token, friendId);

    if (conv) {
      const ok = db.sendMessage({
        session_token,
        conversationId: conv.id,
        text,
      });

      if (ok) {
        const newMessage: Message = {
          id: Date.now().toString(), // lub wyciągnij id z db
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
      // Znajdź konwersację w aktualnym stanie po uczestnikach
      const conv = conversations.find((c) =>
        c.participantIds.includes(friendId)
      );

      // Jeśli konwersacja istnieje w stanie, użyj jej ID,
      // w przeciwnym razie wygeneruj je (getConvId to Twoja funkcja [id1, id2].sort().join("_"))
      const convId = conv ? conv.id : getConvId(userId, friendId);

      // KLUCZ: Przekaż convId, nie friendId!
      db.markConversationRead(session_token, convId);

      setConversations((prev) =>
        prev.map((c) => (c.id === convId ? { ...c, isRead: true } : c))
      );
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
        // sending,
        success,
        activeFriendId,
        openChat,
        closeChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export function useChatCtx() {
  const context = use(ChatContext);
  if (!context) {
    throw new Error("useChatCtx must be used within a ChatProvider");
  }
  return context;
}
