"use client";

import { useEffect, useState } from "react";
import { notFound } from "next/navigation";
import { useUserCtx } from "@/contexts/UserContext";
import { db } from "@/lib/db";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { session_token, userId, isLoading } = useUserCtx();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null); // null = sprawdzam

  useEffect(() => {
    if (isLoading) return;

    if (!session_token || !userId) {
      setIsAdmin(false);
      return;
    }

    const user = db.getUser(userId);
    setIsAdmin(user?.role === "ADMIN");
  }, [session_token, userId, isLoading]);

  if (isLoading || isAdmin === null) {
    return null;
  }

  if (isAdmin === false) {
    notFound();
    return null;
  }

  return <>{children}</>;
}
