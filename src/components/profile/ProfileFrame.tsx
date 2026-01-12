"use client";

import { User } from "@/types";
import { ProfilePicture } from "@/components/ProfilePicture";
import { useUserCtx } from "@/contexts/UserContext";
import { db } from "@/lib/db";
import { ToggleRelationButton } from "@/components/profile/ToggleRelationButton";
import { ProfileDetails } from "@/components/profile/ProfileDetails";
import styles from "./ProfileFrame.module.scss";

export function ProfileFrame({
  user,
  onRelationChange,
}: {
  user: User;
  onRelationChange?: () => void;
}) {
  const { userId: currentUserId, session_token } = useUserCtx();

  if (!currentUserId) return null;

  const currentUser = db.getUser(currentUserId);
  if (!currentUser) return null;

  const isSelf = currentUserId === user.id;
  const isFollowed = currentUser.followedIds.includes(user.id);

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <ProfilePicture user={user} size={64} />{" "}
        <div className={styles.info}>
          <h1>
            {user.name}
            {user.surname}
          </h1>
          <p>{user.email}</p>
        </div>
        {session_token && !isSelf && (
          <div className={styles.actionWrapper}>
            <ToggleRelationButton
              targetId={user.id}
              isFollowed={isFollowed}
              onSuccess={onRelationChange}
            />
          </div>
        )}
      </div>

      <ProfileDetails user={user} />
    </div>
  );
}
