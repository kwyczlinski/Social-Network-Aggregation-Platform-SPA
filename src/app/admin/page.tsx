"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { Navbar } from "@/components/navbar/Navbar";
import { AdminGuard } from "@/components/guards/AdminGuard";
import { db } from "@/lib/db";
import { User, Post } from "@/types/types";
import { useUserCtx } from "@/contexts/UserContext";
import { BlockButton } from "@/components/admin/BlockButton";
import { MediaPreview } from "@/components/admin/MediaPreview";
import styles from "./AdminPage.module.scss";

export default function AdminPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"users" | "posts">("users");
  const [showOnlyBlocked, setShowOnlyBlocked] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const { session_token } = useUserCtx();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchData = useCallback(() => {
    if (!session_token) return;
    setUsers(db.getAllUsers({ session_token }));
    setPosts(db.getAllPosts({ session_token }));
    setLoading(false);
  }, [session_token]);

  useEffect(() => {
    fetchData();
    window.addEventListener("post_change", fetchData);
    window.addEventListener("user_change", fetchData);
    return () => {
      window.removeEventListener("post_change", fetchData);
      window.removeEventListener("user_change", fetchData);
    };
  }, [fetchData]);

  const filteredData = useMemo(() => {
    let data: (User | Post)[] = tab === "users" ? [...users] : [...posts];

    if (showOnlyBlocked) {
      data = data.filter((item) => item.isBlocked);
    }

    if (debouncedQuery.trim()) {
      const q = debouncedQuery.toLowerCase();
      data = data.filter((item: any) => {
        const text =
          tab === "users"
            ? `${item.name} ${item.surname} ${item.id}`
            : `${item.content} ${item.id}`;
        return text.toLowerCase().includes(q);
      });
    }
    return data;
  }, [tab, users, posts, showOnlyBlocked, debouncedQuery]);

  return (
    <AdminGuard>
      <Navbar />
      <main className={styles.mainContainer}>
        <header>
          <h1 className={styles.title}>Panel Moderacji</h1>

          <div className={styles.headerActions}>
            <div className={styles.tabsWrapper}>
              <button
                onClick={() => setTab("users")}
                className={`${styles.tabBtn} ${
                  tab === "users" ? styles.active : ""
                }`}
              >
                Użytkownicy
              </button>
              <button
                onClick={() => setTab("posts")}
                className={`${styles.tabBtn} ${
                  tab === "posts" ? styles.active : ""
                }`}
              >
                Posty
              </button>
            </div>

            <label className={styles.filterLabel}>
              <input
                type="checkbox"
                checked={showOnlyBlocked}
                onChange={(e) => setShowOnlyBlocked(e.target.checked)}
              />
              <span>Tylko zablokowane</span>
            </label>
          </div>

          <div className={styles.searchInputWrapper}>
            <input
              type="text"
              placeholder="Szukaj po treści, imieniu lub ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <svg
              className={styles.searchIcon}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </header>

        <section className={styles.resultsList}>
          {loading ? (
            <div className={styles.statusState}>Synchronizacja...</div>
          ) : filteredData.length === 0 ? (
            <div className={styles.emptyState}>
              Brak wyników dla Twoich filtrów.
            </div>
          ) : (
            filteredData.map((item: any) => (
              <div
                key={item.id}
                className={`${styles.adminItem} ${
                  item.isBlocked ? styles.blocked : ""
                }`}
              >
                <div className={styles.itemInfo}>
                  <div className={styles.textData}>
                    <div className={styles.nameRow}>
                      {item.isBlocked && (
                        <span className={styles.blockBadge}>Blocked</span>
                      )}
                      <span className={styles.primaryText}>
                        {tab === "users"
                          ? `${item.name} ${item.surname}`
                          : item.content}
                      </span>
                    </div>
                    <code className={styles.idText}>ID: {item.id}</code>
                  </div>
                  {tab === "posts" && <MediaPreview post={item} />}
                </div>

                <BlockButton
                  type={tab === "users" ? "user" : "post"}
                  id={item.id}
                  isBlocked={!!item.isBlocked}
                  onBlockChange={fetchData}
                />
              </div>
            ))
          )}
        </section>
      </main>
    </AdminGuard>
  );
}
