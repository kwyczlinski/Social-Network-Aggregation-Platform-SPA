"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { db } from "@/lib/db";

export function GuestGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const session_token = localStorage.getItem("session_token");
    const is_valid_session_token: boolean = session_token
      ? db.validateSessionToken(session_token)
      : false;

    if (is_valid_session_token) {
      router.push("/");
    }
  }, [router]);

  return <>{children}</>;
}
