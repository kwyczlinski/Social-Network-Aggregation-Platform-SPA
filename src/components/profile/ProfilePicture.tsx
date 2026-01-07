"use client";

import { User } from "@/types/types";
import styles from "./ProfilePicture.module.scss";

interface ProfilePictureProps {
  user: User;
  size?: number;
}

function getColorFromId(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  return `hsl(${h}, 45%, 60%)`;
}

export function ProfilePicture({ user, size = 48 }: ProfilePictureProps) {
  const bgColor = getColorFromId(user.id);
  const initials = user.name[0]?.toUpperCase() ?? "?";

  return (
    <div
      className={styles.profileCircle}
      style={{
        width: size,
        height: size,
        background: bgColor,
        fontSize: `${size * 0.45}px`,
        color: "#FFFFFF",
      }}
      title={`${user.name} ${user.surname}`}
    >
      {initials}
    </div>
  );
}
