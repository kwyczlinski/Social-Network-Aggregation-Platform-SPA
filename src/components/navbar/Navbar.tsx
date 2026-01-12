"use client";

import { Search } from "@/components/navbar/Search";
import { Logo } from "@/components/navbar/Logo";
import { ProfileButton } from "@/components/navbar/ProfileButton";
import { NotificationMenu } from "@/components/navbar/NotificationMenu";
import { EventsLink } from "@/components/navbar/EventsLink";
import styles from "./Navbar.module.scss";

export function Navbar() {
  return (
    <nav className={styles.navbar}>
      <div className={styles.leftSection}>
        <Search />
      </div>
      <div className={styles.centerLogo}>
        <Logo />
      </div>
      <div className={styles.rightSection}>
        <NotificationMenu />
        <EventsLink />
        <ProfileButton />
      </div>
    </nav>
  );
}
