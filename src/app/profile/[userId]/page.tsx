"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Navbar } from "@/components/navbar/Navbar";
import { db } from "@/lib/db";
import { User } from "@/types/types";
import { ProfileFrame } from "@/components/profile/ProfileFrame";
import { LoginGuard } from "@/components/guards/LoginGuard";
import { ProfilePosts } from "@/components/profile/ProfilePosts";
import styles from "./UserProfile.module.scss";
import { FriendsSidebar } from "@/components/chat/FriendsSidebar";

export default function UserProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    const result = db.getUser(userId);
    setUser(result ?? null);
    setLoading(false);
  }, [userId]);

  const refreshUser = () => {
    const result = db.getUser(userId);
    setUser(result ?? null);
  };

  return (
    <main className={styles.profileLayout}>
      <LoginGuard>
        <Navbar />
        <FriendsSidebar />

        <div className={styles.contentWrapper}>
          <div className={styles.container}>
            {loading ? (
              <div className={`${styles.statusMessage} ${styles.loading}`}>
                Loading...
              </div>
            ) : user ? (
              <>
                <ProfileFrame user={user} onRelationChange={refreshUser} />
                <div className={styles.postsSection}>
                  <ProfilePosts userId={userId} />
                </div>
              </>
            ) : (
              <div className={`${styles.statusMessage} ${styles.error}`}>
                Nie ma takiego użytkownika.
              </div>
            )}
          </div>
        </div>
      </LoginGuard>
    </main>
  );
}
