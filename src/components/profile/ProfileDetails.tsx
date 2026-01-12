"use client";

import { User } from "@/types";
import styles from "./ProfileDetails.module.scss";

export function ProfileDetails({ user }: { user: User }) {
  const details: string[] = [];

  if (user.dateOfBirth) details.push(`Date of birth: ${user.dateOfBirth}`);
  if (user.phoneNumber) details.push(`Phone number: ${user.phoneNumber}`);

  if (user.friendIds) {
    const count = user.friendIds.length;
    let label = "people";
    if (count === 1) label = "person";

    details.push(`Network size: ${count} ${label}`);
  }

  return (
    <div className={styles.detailsContainer}>
      {details.length > 0 && (
        <div className={styles.metadataRow}>
          {details.map((item, index) => (
            <span key={index}>
              {item}
              {index < details.length - 1 && (
                <span className={styles.separator}> · </span>
              )}
            </span>
          ))}
        </div>
      )}

      {user.bio && <div className={styles.bio}>{user.bio}</div>}
    </div>
  );
}
