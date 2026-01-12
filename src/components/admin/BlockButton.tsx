"use client";

import { useState } from "react";
import { db } from "@/lib/db";
import { ConfirmationModal } from "@/components/admin/ConfirmationModal";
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
    const newState = !isBlocked;
    if (type === "user") {
      db.setUserBlocked(id, newState);
    } else {
      db.setPostBlocked(id, newState);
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
        title={isBlocked ? "Unblock?" : "Block?"}
        confirmLabel={isBlocked ? "Unblock now" : "I am sure to block"}
        message={`Are you sure you want to change block status of this ${
          type === "user" ? "user" : "post"
        }?`}
      />
    </>
  );
}
