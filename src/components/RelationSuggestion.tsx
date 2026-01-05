"use client";

import { db } from "@/lib/db";
import { useUserCtx } from "@/contexts/UserContext";
import { useState, useEffect } from "react";
import Link from "next/link";
import { ProfilePicture } from "@/components/profile/ProfilePicture";
import styles from "./RelationSuggestion.module.scss";

export function RelationSuggestion() {
  const { session_token } = useUserCtx();
  const [suggestedUsers, setSuggestedUsers] = useState<any[]>([]);

  useEffect(() => {
    if (!session_token) return;
    const suggestions = db.getRelationSuggestion(session_token);
    const users = suggestions.map((id: string) => db.getUser(id));
    setSuggestedUsers(users.filter(Boolean));
  }, [session_token]);

  if (!session_token || suggestedUsers.length === 0) return null;

  return (
    <div className={styles.container}>
      <h3 className={styles.title}>Propozycje znajomych</h3>
      <ul className={styles.userList}>
        {suggestedUsers.map((user) => (
          <li key={user.id} className={styles.userItem}>
            <Link href={`/profile/${user.id}`} className={styles.userLink}>
              <ProfilePicture user={user} size={48} />
              <span className={styles.userName}>
                {user.name} <br /> {user.surname}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
