"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { User } from "@/types/types";
import { db } from "../../lib/db";

const NUM_SEARCH_RES = 10;

type SearchResult = { type: "user"; value: User };

export function Search() {
  const [query, setQuery] = useState("");
  const [searchRes, setSearchRes] = useState<SearchResult[]>([]);

  useEffect(() => {
    let active = true;
    const trimmedQuery = query.trim();

    if (!trimmedQuery) {
      setSearchRes([]);
      return;
    }
    let debounceTimeout: ReturnType<typeof setTimeout> | null = null;
    debounceTimeout && clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      const userResults = db.searchUsers(trimmedQuery).slice(0, NUM_SEARCH_RES);
      if (active) {
        setSearchRes([
          ...userResults.map((u) => ({ type: "user" as const, value: u })),
        ]);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(debounceTimeout);
    };
  }, [query]);

  return (
    <div className="search-container">
      <input
        type="search"
        placeholder="Szukaj użytkowników..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="results-list">
        {searchRes.length > 0
          ? searchRes.slice(0, NUM_SEARCH_RES).map((res) => (
              <div key={`${res.type}-${res.value.id}`} className="search-item">
                <Link href={`/profile/${res.value.id}`}>
                  👤 {res.value.name} {res.value.surname}
                </Link>
              </div>
            ))
          : query && <p>No results found</p>}
      </div>
    </div>
  );
}
