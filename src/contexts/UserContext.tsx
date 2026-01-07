"use client";

import { createContext, useState, ReactNode, use, useEffect } from "react";
import { db } from "@/lib/db";
import { toast } from "react-toastify";
import { useLSEvent } from "@/hooks/useLSEvent";

function setSessionToken(session_token: string, days = 1) {
  const expires = new Date(Date.now() + days * 864e5).toUTCString();
  document.cookie = `session_token=${encodeURIComponent(
    session_token
  )}; expires=${expires}; path=/`;
}

function getSessionToken(): string | null {
  return (
    document.cookie
      .split("; ")
      .find((str) => str.startsWith("session_token="))
      ?.split("=")[1] || null
  );
}

function deleteSessionToken() {
  document.cookie = `session_token=; Max-Age=0; path=/`;
}

export type UserContextType = {
  session_token: string | null;
  userId: string | null;
  isLoading: boolean;
  setUser: (data: {
    session_token: string | null;
    userId: string | null;
  }) => void;
  logout: () => void;
  clearUser: () => void;
};

const UserContext = createContext<UserContextType | null>(null);

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUserData] = useState<{
    session_token: string | null;
    userId: string | null;
  }>({
    session_token: null,
    userId: null,
  });

  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let savedToken = getSessionToken();

    if (savedToken) {
      const userId = db.getUserIdFromSession(savedToken);
      if (userId) {
        setUserData({ session_token: savedToken, userId });
      } else {
        deleteSessionToken();
        setUserData({ session_token: null, userId: null });
      }
    } else {
      setUserData({ session_token: null, userId: null });
    }

    setIsLoading(false);
  }, []);

  useLSEvent("userBlocked", (data) => {
    if (data?.userId === user.userId) {
      logout();
      window.location.href = "/login";
    }
  });
  const setUser = (data: {
    session_token: string | null;
    userId: string | null;
  }) => {
    setUserData(data);
    if (data.session_token) {
      setSessionToken(data.session_token);
    } else {
      deleteSessionToken();
    }
  };

  const clearUser = () => {
    const session_token = getSessionToken();
    if (session_token) db.removeSession(session_token);
    deleteSessionToken();
    setUserData({ session_token: null, userId: null });
  };

  const logout = () => {
    const session_token = getSessionToken();
    if (session_token) db.removeSession(session_token);

    toast.info("Logged out succesfully", {
      toastId: "login-guard",
    });

    deleteSessionToken();
    setUserData({ session_token: null, userId: null });
  };

  return (
    <UserContext.Provider
      value={{
        session_token: user.session_token,
        userId: user.userId,
        isLoading,
        setUser,
        logout,
        clearUser,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export function useUserCtx() {
  const context = use(UserContext);
  if (!context) {
    throw new Error("useUserContext must be used within UserProvider");
  }
  return context;
}
