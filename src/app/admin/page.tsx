"use client";

import { useState, useMemo } from "react";
import { Navbar } from "@/components/navbar/Navbar";
import { AdminGuard } from "@/components/guards/AdminGuard";
import { FilterPanel } from "@/components/admin/FilterPanel";
import { ModerationContent } from "@/components/admin/ModerationContent";
import styles from "./AdminPage.module.scss";

export default function AdminPage() {
  const [tab, setTab] = useState<"users" | "posts">("users");
  const [showOnlyBlocked, setShowOnlyBlocked] = useState(false);
  const [debouncedQuery, setDebouncedQuery] = useState("");

  const props = useMemo(
    () => ({
      tab: { val: tab, set: setTab },
      onlyBlocked: { val: showOnlyBlocked, set: setShowOnlyBlocked },
      debouncedQuery: { val: debouncedQuery, set: setDebouncedQuery },
    }),
    [tab, showOnlyBlocked, debouncedQuery]
  );

  return (
    <AdminGuard>
      <Navbar />
      <main className={styles.mainContainer}>
        <FilterPanel {...props} />
        <ModerationContent {...props} />
      </main>
    </AdminGuard>
  );
}
