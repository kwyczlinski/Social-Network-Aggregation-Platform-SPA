"use client";

import { User } from "@/types/types";
import styles from "./ProfilePicture.module.scss";

interface ProfilePictureProps {
  user: User;
  size?: number;
}

// Updated Helper: Muted tones for the Charcoal theme
function getColorFromId(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  const h = Math.abs(hash) % 360;
  // S=45% and L=60% gives a more "Discord-like" matte pastel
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
        color: "#FFFFFF", // White text stays readable on muted pastels
      }}
      title={`${user.name} ${user.surname}`}
    >
      {initials}
    </div>
  );
}
