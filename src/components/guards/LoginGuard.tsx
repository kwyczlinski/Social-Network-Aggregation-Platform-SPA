"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/Spinner";
import { toast } from "react-toastify";
import { useUserCtx } from "@/contexts/UserContext";
import styles from "./Guard.module.scss";

export function LoginGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session_token, isLoading } = useUserCtx();

  useEffect(() => {
    if (isLoading) return;

    if (!session_token) {
      toast.error("Sesja wygasła, zaloguj się", {
        toastId: "login-guard",
      });
      router.push("/login");
    }
  }, [session_token, isLoading, router]);

  if (isLoading) {
    return (
      <div className={styles.fullPageLoading}>
        <Spinner />
        <p className={styles.loadingText}>Sprawdzanie czy jesteś zalogowany</p>
      </div>
    );
  }

  return session_token ? <>{children}</> : null;
}
