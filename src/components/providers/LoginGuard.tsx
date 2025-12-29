"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/Spinner";
import { toast } from "react-toastify";
import { useUserCtx } from "@/contexts/UserContext";

export function LoginGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session_token, isLoading } = useUserCtx();

  useEffect(() => {
    if (isLoading) return;

    //Czy sesja wygasła lub nie istniała
    if (!session_token) {
      toast.error("Session expired, please log in", {
        autoClose: 1000,
        hideProgressBar: false,
        toastId: "login-guard",
      });
      router.push("/login");
    }
  }, [session_token, isLoading, router]);

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  }

  return session_token ? <>{children}</> : null;
}
