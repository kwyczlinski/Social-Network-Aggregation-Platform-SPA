"use client";

import { createContext, useState, ReactNode, use, useEffect } from "react";
import { db } from "@/lib/db";
import { toast } from "react-toastify";

export type UserContextType = {
  session_token: string | null;
  userId: string | null;
  isLoading: boolean; // czy jeszcze wczytujemy dane z localStorage
  setUser: (data: {
    session_token: string | null;
    userId: string | null;
  }) => void;
  logout: () => void;
};

const UserContext = createContext<UserContextType | null>(null);

export const UserContextProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUserData] = useState<{
    session_token: string | null;
    userId: string | null;
  }>({
    session_token: null,
    userId: null,
  });

  const [isLoading, setIsLoading] = useState(true); // Startujemy w trybie ładowania

  // Synchronizacja z localStorage przy załadowaniu aplikacji
  useEffect(() => {
    const savedToken = localStorage.getItem("session_token");

    if (savedToken) {
      // Jeśli mamy token, próbujemy wyciągnąć z bazy ID użytkownika
      const userId = db.getUserIdFromSession(savedToken);
      if (userId) {
        setUserData({ session_token: savedToken, userId });
      } else {
        // Jeśli token w localStorage jest nieprawidłowy/wygasł
        localStorage.removeItem("session_token");
      }
    }

    setIsLoading(false); // Kończymy inicjalizację danych
  }, []);

  const setUser = (data: {
    session_token: string | null;
    userId: string | null;
  }) => {
    setUserData(data);
  };

  const logout = () => {
    const session_token = localStorage.getItem("session_token");
    if (session_token) db.removeSession(session_token);
    toast.info("Logged out succesfully", {
      autoClose: 1000,
      hideProgressBar: false,
      toastId: "login-guard",
    });
    setUserData({ session_token: null, userId: null }); // wyczyszczenie zaaktualizuje guardy
  };

  return (
    <UserContext.Provider
      value={{
        session_token: user.session_token,
        userId: user.userId,
        isLoading, // Przekazujemy stan ładowania
        setUser,
        logout,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export function useUserCtx() {
  const context = use(UserContext);
  if (!context) {
    throw new Error("useUserContext must be used within UserContextProvider");
  }
  return context;
}
