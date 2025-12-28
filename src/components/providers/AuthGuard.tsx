"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/Spinner";
import { db } from "@/lib/db";

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);

  useEffect(() => {
    const session_token = localStorage.getItem("session_token");
    const is_valid_session_token: boolean = session_token
      ? db.validateSessionToken(session_token)
      : false;

    if (!is_valid_session_token) {
      router.push("/login");
    } else {
      setIsAuthenticated(true);
    }
  }, [router]);

  // Stan null -> jeszcze sprawdzamy localStorage
  if (isAuthenticated === null) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return <>{children}</>;
}
