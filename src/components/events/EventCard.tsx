"use client";

import { SocialEvent } from "@/types/types";
import { useUserCtx } from "@/contexts/UserContext";
import { db } from "@/lib/db";
import styles from "./EventCard.module.scss";

interface EventCardProps {
  event: SocialEvent;
  isPast: boolean;
}

export function EventCard({ event, isPast }: EventCardProps) {
  const { session_token, userId } = useUserCtx();

  if (!session_token || !userId) return null;

  const isParticipating = event.participants.includes(userId);

  const handleToggleParticipation = () => {
    if (isParticipating) {
      db.withdrawFromSocialEvent({ session_token, eventId: event.id });
    } else {
      db.takePartInSocialEvent({ session_token, eventId: event.id });
    }
  };

  const eventDate = new Date(event.date).toLocaleString("pl-PL", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className={`${styles.card} ${isPast ? styles.past : ""}`}>
      <div className={styles.header}>
        <span className={styles.date}>{eventDate}</span>
        <span className={styles.participantCount}>
          👥 {event.participants.length}
        </span>
      </div>

      <h3 className={styles.title}>{event.title}</h3>
      <p className={styles.location}>📍 {event.location}</p>
      <p className={styles.description}>{event.description}</p>

      {!isPast ? (
        <button
          onClick={handleToggleParticipation}
          className={`${styles.joinBtn} ${
            isParticipating ? styles.active : ""
          }`}
        >
          {isParticipating ? "Zrezygnuj" : "Wezmę udział"}
        </button>
      ) : (
        <div className={styles.finishedLabel}>Wydarzenie zakończone</div>
      )}
    </div>
  );
}
