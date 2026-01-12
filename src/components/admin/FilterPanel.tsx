import { useState, useEffect } from "react";
import { ModerationState } from "@/types";
import styles from "./FilterPanel.module.scss";

export function FilterPanel({
  tab,
  onlyBlocked,
  debouncedQuery,
}: ModerationState) {
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => debouncedQuery.set(searchQuery), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  return (
    <header>
      <h1 className={styles.title}>Panel Moderacji</h1>

      <div className={styles.headerActions}>
        <div className={styles.tabsWrapper}>
          <button
            onClick={() => tab.set("users")}
            className={`${styles.tabBtn} ${
              tab.val === "users" ? styles.active : ""
            }`}
          >
            Użytkownicy
          </button>
          <button
            onClick={() => tab.set("posts")}
            className={`${styles.tabBtn} ${
              tab.val === "posts" ? styles.active : ""
            }`}
          >
            Posty
          </button>
        </div>

        <label className={styles.filterLabel}>
          <input
            type="checkbox"
            checked={onlyBlocked.val}
            onChange={(e) => onlyBlocked.set(e.target.checked)}
          />
          <span>Tylko zablokowane</span>
        </label>
      </div>

      <div className={styles.searchInputWrapper}>
        <input
          type="text"
          placeholder="Search by content, name or ID..."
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
  );
}
