"use client";

import { useState } from "react";
import { db } from "@/lib/db";
import { ConfirmationModal } from "./ConfirmationModal";
import styles from "./BlockButton.module.scss";

interface BlockButtonProps {
  type: "user" | "post";
  id: string;
  isBlocked: boolean;
  onBlockChange: () => void;
}

export function BlockButton({
  type,
  id,
  isBlocked,
  onBlockChange,
}: BlockButtonProps) {
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const handleAction = () => {
    const nextState = !isBlocked;
    if (type === "user") {
      db.setUserBlocked(id, nextState);
    } else {
      db.setPostBlocked(id, nextState);
    }
    onBlockChange();
    setIsConfirmOpen(false);
  };

  const buttonClass = `${styles.btn} ${
    isBlocked ? styles.unblockAction : styles.blockAction
  }`;

  return (
    <>
      <button className={buttonClass} onClick={() => setIsConfirmOpen(true)}>
        {isBlocked ? "Unblock" : "Block"}
      </button>

      <ConfirmationModal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleAction}
        variant={isBlocked ? "success" : "danger"}
        title={isBlocked ? "Odblokować?" : "Zablokować?"}
        confirmLabel={isBlocked ? "Odblokuj teraz" : "Zablokuj definitywnie"}
        message={`Czy na pewno chcesz zmienić status blokady dla tego ${
          type === "user" ? "użytkownika" : "posta"
        }?`}
      />
    </>
  );
}
