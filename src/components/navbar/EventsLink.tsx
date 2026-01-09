"use client";

import { CalendarDays } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import styles from "./Navbar.module.scss";
import { useUserCtx } from "@/contexts/UserContext";
import { db } from "@/lib/db";
import { useEffect, useState } from "react";
import { useLSEvent } from "@/hooks/useLSEvent";

export function EventsLink() {
  const pathname = usePathname();
  const router = useRouter();
  const isActive = pathname === "/events";
  const { session_token } = useUserCtx();
  const [hasUpcomingEvent, setHasUpcomingEvent] = useState(false);

  function checkClosest() {
    if (!session_token) {
      setHasUpcomingEvent(false);
      return;
    }
    const closest = db.getClosestSignedInEvent({ session_token });
    if (!closest) {
      setHasUpcomingEvent(false);
      return;
    }
    const now = new Date();
    const eventTime = new Date(closest.date);
    const diffMs = eventTime.getTime() - now.getTime();
    setHasUpcomingEvent(diffMs >= 0 && diffMs <= 24 * 60 * 60 * 1000);
  }

  useEffect(() => {
    checkClosest();
  }, [session_token]);

  useLSEvent("eventChange", () => {
    checkClosest();
  });

  const handleClick = (e: React.MouseEvent) => {
    if (isActive) {
      e.preventDefault();
      router.push("/");
    }
  };

  return (
    <Link
      href="/events"
      onClick={handleClick}
      className={`${styles.navLink} ${isActive ? styles.active : ""}`}
      title="Wydarzenia"
    >
      <CalendarDays size={22} strokeWidth={isActive ? 2.5 : 2} />
      {hasUpcomingEvent && <span className={styles.indicator} />}
    </Link>
  );
}
