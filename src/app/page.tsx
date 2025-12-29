"use client";

import { useRouter } from "next/navigation";
import { LoginGuard } from "@/components/providers/LoginGuard";
import { Navbar } from "@/components/Navbar/Navbar";
import { useUserCtx } from "@/contexts/UserContext";
import { db } from "@/lib/db";

export default function Home() {
  const { session_token } = useUserCtx();
  const userId = db.getUserIdFromSession(session_token);
  const user = db.getUser(userId);

  return (
    <LoginGuard>
      <main>
        <Navbar />
        <h1>{`Witaj w aplikacji! ${user?.name} ${user?.surname}`}</h1>
        {/* Reszta Twojej strony głównej */}
      </main>
    </LoginGuard>
  );
}
