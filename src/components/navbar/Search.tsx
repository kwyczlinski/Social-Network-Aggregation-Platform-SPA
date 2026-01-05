"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { User } from "@/types/types";
import { db } from "@/lib/db";
import { useOutsideClick } from "@/hooks/useOutsideClick";
import styles from "./Search.module.scss";

const NUM_SEARCH_RES = 10;
type SearchResult = { type: "user"; value: User };

export function Search() {
  const [query, setQuery] = useState("");
  const [searchRes, setSearchRes] = useState<SearchResult[]>([]);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  useOutsideClick(resultsRef, () => setQuery(""), !!query);

  useEffect(() => {
    let active = true;
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setSearchRes([]);
      return;
    }

    const debounceTimeout = setTimeout(() => {
      const userResults = db.searchUsers(trimmedQuery).slice(0, NUM_SEARCH_RES);
      if (active) {
        setSearchRes(userResults.map((u) => ({ type: "user", value: u })));
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(debounceTimeout);
    };
  }, [query]);

  return (
    <div className={styles.searchContainer}>
      <input
        type="search"
        placeholder="Szukaj użytkowników..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={styles.searchInput}
        autoComplete="off"
        aria-label="Szukaj użytkowników"
      />

      {query && (
        <div ref={resultsRef} className={styles.resultsDropdown}>
          {searchRes.length > 0 ? (
            searchRes.map((res, idx) => (
              <div
                key={`${res.type}-${res.value.id}`}
                className={`${styles.resultItem} ${
                  hoveredIdx === idx ? styles.isHovered : ""
                }`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                tabIndex={0}
              >
                <Link
                  href={`/profile/${res.value.id}`}
                  className={styles.resultLink}
                >
                  <span style={{ fontSize: "1rem" }}>👤</span>
                  <span style={hoveredIdx === idx ? { fontWeight: 600 } : {}}>
                    {res.value.name} {res.value.surname}
                  </span>
                </Link>
              </div>
            ))
          ) : (
            <p className={styles.noResults}>No results found</p>
          )}
        </div>
      )}
    </div>
  );
}
