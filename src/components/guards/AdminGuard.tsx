"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useUserCtx } from "@/contexts/UserContext";
import { Spinner } from "@/components/Spinner";
import { toast } from "react-toastify";
import { db } from "@/lib/db";
import styles from "./Guard.module.scss";

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { session_token, userId, isLoading } = useUserCtx();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (isLoading || !userId) return;

    const user = db.getUser(userId);
    if (!user) return;

    if (user.role !== "ADMIN") {
      if (!session_token) {
        toast.error("Sesja wygasła, zaloguj się", {
          toastId: "login-guard",
        });
        router.push("/login");
      } else {
        toast.info("Jesteś już zalogowany", {
          autoClose: 500,
          toastId: "guest-guard",
        });
        router.push("/");
      }
    } else {
      setIsAdmin(true);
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

  return isAdmin ? <>{children}</> : null;
}
