"use client";

import { useRouter } from "next/navigation";
import { AuthGuard } from "@/components/providers/AuthGuard";

export default function Home() {
  const router = useRouter();

  return (
    <AuthGuard>
      <main>
        <h1>Witaj w aplikacji!</h1>
        {/* Reszta Twojej strony głównej */}
      </main>
    </AuthGuard>
  );
}
