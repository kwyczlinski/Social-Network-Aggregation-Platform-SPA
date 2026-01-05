"use client";

// Development-only: populate local storage for testing
if (process.env.NODE_ENV === "development") {
  import("../../development-testing/populateLocalStorage");
}

import { Navbar } from "@/components/navbar/Navbar";
import { LoginGuard } from "@/components/guards/LoginGuard";
import { InfiniteScroll } from "@/components/InfiniteScroll";
import { RelationSuggestion } from "@/components/RelationSuggestion";
import styles from "./Home.module.scss";
// import { db } from "@/lib/db";
// import { useUserCtx } from "@/contexts/UserContext";

// function TestSendNotifButton() {
//   const { userId } = useUserCtx();
//   if (!userId || process.env.NODE_ENV !== "development") return null;

//   return (
//     <button
//       className="self-start px-4 py-1 mb-4 rounded bg-blue-500 text-white hover:bg-blue-600 transition shadow-sm font-medium"
//       onClick={() => {
//         db.addNotification({
//           message: `Olga skomentował Twój post`,
//           type: "COMMENT",
//           recipientId: userId,
//           senderId: "user_10004",
//         });
//       }}
//       type="button"
//     >
//       Send test notification
//     </button>
//   );
// }

export default function Home() {
  return (
    <main className={styles.mainLayout}>
      <LoginGuard>
        <header>
          <Navbar />
        </header>

        <section className={styles.feedContainer}>
          {/* <TestSendNotifButton /> */}
          <RelationSuggestion />
          <InfiniteScroll />
        </section>
      </LoginGuard>
    </main>
  );
}
