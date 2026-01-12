import { useState, useEffect, useMemo, useCallback } from "react";
import { useUserCtx } from "@/contexts/UserContext";
import { MediaPreview } from "@/components/admin/MediaPreview";
import { BlockButton } from "@/components/admin/BlockButton";
import { db } from "@/lib/db";
import { User, Post, ModerationState } from "@/types";
import styles from "./ModerationContent.module.scss";

export function ModerationContent({
  tab,
  onlyBlocked,
  debouncedQuery,
}: ModerationState) {
  const [users, setUsers] = useState<User[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const { session_token } = useUserCtx();

  const fetchData = useCallback(() => {
    if (!session_token) return;
    setUsers(db.getAllUsers({ session_token }));
    setPosts(db.getAllPosts({ session_token }));
    setLoading(false);
  }, [session_token]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // add useLSEvents hook to add users as they create accounts

  const filteredData = useMemo(() => {
    let data: (User | Post)[] = tab.val === "users" ? [...users] : [...posts];

    if (onlyBlocked.val) {
      data = data.filter((item) => item.isBlocked);
    }

    if (debouncedQuery.val.trim()) {
      const q = debouncedQuery.val.toLowerCase();
      data = data.filter((item: any) => {
        const text =
          tab.val === "users"
            ? `${item.name} ${item.surname} ${item.id}`
            : `${item.content} ${item.id}`;
        return text.toLowerCase().includes(q);
      });
    }
    return data;
  }, [tab.val, users, posts, onlyBlocked.val, debouncedQuery.val]);

  return (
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
                    {tab.val === "users"
                      ? `${item.name} ${item.surname}`
                      : item.content}
                  </span>
                </div>
                <code className={styles.idText}>ID: {item.id}</code>
              </div>
              {tab.val === "posts" && <MediaPreview post={item} />}
            </div>

            <BlockButton
              type={tab.val === "users" ? "user" : "post"}
              id={item.id}
              isBlocked={!!item.isBlocked}
              onBlockChange={fetchData}
            />
          </div>
        ))
      )}
    </section>
  );
}
