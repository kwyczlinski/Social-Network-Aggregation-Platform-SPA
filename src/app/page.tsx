"use client";

// // Development-only: populate local storage for testing
// if (process.env.NODE_ENV === "development") {
//   import("../../development-testing/populateLocalStorage");
// }

import { Navbar } from "@/components/navbar/Navbar";
import { LoginGuard } from "@/components/guards/LoginGuard";
import { InfiniteScroll } from "@/components/InfiniteScroll";
import { RelationSuggestion } from "@/components/RelationSuggestion";
import styles from "./Home.module.scss";
import { FriendsSidebar } from "@/components/chat/FriendsSidebar";

export default function Home() {
  return (
    <LoginGuard>
      <main className={styles.mainLayout}>
        <Navbar />
        <FriendsSidebar />
        <section className={styles.feedContainer}>
          <RelationSuggestion />
          <InfiniteScroll />
        </section>
      </main>
    </LoginGuard>
  );
}
