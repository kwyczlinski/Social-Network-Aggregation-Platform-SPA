"use client";

import { useRef, useState } from "react";
import { db } from "@/lib/db";
import { Spinner } from "@/components/Spinner";
import { useUserCtx } from "@/contexts/UserContext";
import { toast, Flip } from "react-toastify";
import styles from "./ToggleRelationButton.module.scss";

interface ToggleRelationButtonProps {
  targetId: string;
  isFollowed: boolean;
  onSuccess?: (added: boolean) => void;
}

export function ToggleRelationButton({
  targetId,
  isFollowed,
  onSuccess,
}: ToggleRelationButtonProps) {
  const { session_token } = useUserCtx();
  const [loading, setLoading] = useState(false);
  const [hovered, setHovered] = useState(false);
  const toastId = useRef<ReturnType<typeof toast> | null>(null);

  if (!session_token) return null;

  const handleToggle = async () => {
    if (loading) return;
    setLoading(true);

    try {
      const ok = isFollowed
        ? db.removeRelation({ session_token, targetId })
        : db.addRelation({ session_token, targetId });

      if (ok) {
        const msg = isFollowed ? "Usunięto z sieci" : "Dodano do sieci";
        if (!toastId.current) {
          toastId.current = toast(msg, {
            type: isFollowed ? "info" : "success",
          });
        } else {
          toast.update(toastId.current, {
            render: msg,
            type: isFollowed ? "info" : "success",
            transition: Flip,
          });
        }
        onSuccess?.(!isFollowed);
      } else {
        toast.error("Wystąpił błąd.");
      }
    } catch {
      toast.error("Błąd połączenia.");
    } finally {
      setLoading(false);
    }
  };

  const getButtonContent = () => {
    if (loading)
      return (
        <>
          <Spinner /> {isFollowed ? "Usuwanie..." : "Dodawanie..."}
        </>
      );
    if (isFollowed) return hovered ? "Usuń z sieci" : "W Twojej sieci";
    return "Dodaj do sieci";
  };

  return (
    <div className={styles.container}>
      <button
        onClick={handleToggle}
        disabled={loading}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={`${styles.button} ${
          isFollowed ? styles.followed : styles.unfollowed
        }`}
        type="button"
      >
        {getButtonContent()}
      </button>
    </div>
  );
}
