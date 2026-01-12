"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Spinner } from "@/components/Spinner";
import { toast } from "react-toastify";
import { useUserCtx } from "@/contexts/UserContext";
import { db } from "@/lib/db";
import styles from "./Guard.module.scss";

export function LoginGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session_token, isLoading } = useUserCtx();

  useEffect(() => {
    if (isLoading) return;

    const session_valid = db.validateSessionToken(session_token);
    if (!session_valid) {
      toast.error("Session timed out, please log in again", {
        toastId: "login-guard",
      });
      router.push("/login");
    }
  }, [session_token, isLoading, router]);

  if (isLoading) {
    return (
      <div className={styles.fullPageLoading}>
        <Spinner />
        <p className={styles.loadingText}>Checking if you are logged in</p>
      </div>
    );
  }

  return session_token ? <>{children}</> : null;
}
