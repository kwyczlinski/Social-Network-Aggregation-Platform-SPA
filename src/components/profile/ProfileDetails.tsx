"use client";

import { User } from "@/types/types";
import styles from "./ProfileDetails.module.scss";

export function ProfileDetails({ user }: { user: User }) {
  const details: string[] = [];

  if (user.dateOfBirth) details.push(`Data urodzenia: ${user.dateOfBirth}`);
  if (user.phoneNumber) details.push(`Telefon: ${user.phoneNumber}`);

  if (user.friendIds) {
    const count = user.friendIds.length;
    let label = "osób";
    if (count === 1) label = "osoba";
    else if (count >= 2 && count <= 4) label = "osoby";

    details.push(`Sieć kontaktów: ${count} ${label}`);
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
