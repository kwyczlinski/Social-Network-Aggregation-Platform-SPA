"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUserCtx } from "@/contexts/UserContext";
import { Spinner } from "@/components/Spinner";
import { toast } from "react-toastify";
import { db } from "@/lib/db";
import styles from "./Guard.module.scss";

export function GuestGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session_token, isLoading, clearUser } = useUserCtx();

  useEffect(() => {
    if (isLoading) return;

    const session_valid = db.validateSessionToken(session_token);
    if (session_valid) {
      toast.info("You are already logged in", {
        autoClose: 500,
        toastId: "guest-guard",
      });
      router.push("/");
    } else {
      clearUser();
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

  return !session_token ? <>{children}</> : null;
}
