"use client";

import { useEffect, useState } from "react";
import { SocialEvent } from "@/types";
import { useLSEvent } from "@/hooks/useLSEvent";
import { EventCard } from "@/components/events/EventCard";
import styles from "./EventsPage.module.scss";
import { db } from "@/lib/db";
import { useUserCtx } from "@/contexts/UserContext";
import { LoginGuard } from "@/components/guards/LoginGuard";
import { Navbar } from "@/components/navbar";
import { FriendsSidebar } from "@/components/chat/FriendsSidebar";

export default function EventsPage() {
  const [events, setEvents] = useState<SocialEvent[]>([]);
  const [now, setNow] = useState(new Date());
  const { session_token } = useUserCtx();

  useEffect(() => {
    if (session_token) {
      setEvents(db.getSocialEvents({ session_token }));
    }

    // co minute sprawdź czy nie przenieść eventu do archiwum
    const timer = setInterval(() => {
      setNow(new Date());
    }, 60000);

    return () => clearInterval(timer);
  }, [session_token]);

  useLSEvent("eventChange", (data) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === data.eventId ? { ...e, participants: data.participants } : e
      )
    );
  });

  const upcoming = events
    .filter((e) => new Date(e.date) >= now)
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const past = events
    .filter((e) => new Date(e.date) < now)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  return (
    <LoginGuard>
      <Navbar />
      <FriendsSidebar />

      <main className={styles.container}>
        <header>
          <h1 className={styles.sectionTitle}>
            Incoming events <span>({upcoming.length})</span>
          </h1>
        </header>

        {upcoming.length > 0 ? (
          <div className={styles.grid}>
            {upcoming.map((event) => (
              <EventCard key={event.id} event={event} isPast={false} />
            ))}
          </div>
        ) : (
          <div className={styles.empty}>
            <p>Currently there are no new events.</p>
          </div>
        )}

        {past.length > 0 && (
          <>
            <hr className={styles.divider} />
            <h2 className={styles.sectionTitle}>Archive</h2>
            <div className={styles.grid}>
              {past.map((event) => (
                <EventCard key={event.id} event={event} isPast={true} />
              ))}
            </div>
          </>
        )}
      </main>
    </LoginGuard>
  );
}
