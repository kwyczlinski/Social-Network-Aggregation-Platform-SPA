"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useUserCtx } from "@/contexts/UserContext";
import { Spinner } from "@/components/Spinner";
import { toast } from "react-toastify";
import styles from "./Guard.module.scss";

export function GuestGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session_token, isLoading } = useUserCtx();

  useEffect(() => {
    if (isLoading) return;

    if (session_token) {
      toast.info("Jesteś już zalogowany", {
        autoClose: 500,
        toastId: "guest-guard",
      });
      router.push("/");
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

  return !session_token ? <>{children}</> : null;
}
