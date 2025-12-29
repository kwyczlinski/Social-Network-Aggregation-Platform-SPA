"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { User, Group } from "@/types/types";
import { db } from "../../lib/db";

const NUM_SEARCH_RES = 10;
const USERS_TO_GROUPS_PROP = 7 / 10;

const MAX_NUM_USR = Math.ceil(NUM_SEARCH_RES * USERS_TO_GROUPS_PROP);

// Definicja typu dla wyników wyszukiwania
type SearchResult =
  | { type: "user"; value: User }
  | { type: "group"; value: Group };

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
      const userResults = db
        .searchUsers(trimmedQuery)
        .slice(0, MAX_NUM_USR - 1);
      const num_group = NUM_SEARCH_RES - userResults.length;
      const groupResults = db
        .searchGroups(trimmedQuery)
        .slice(0, num_group - 1);
      if (active) {
        setSearchRes([
          ...userResults.map((u) => ({ type: "user" as const, value: u })),
          ...groupResults.map((g) => ({ type: "group" as const, value: g })),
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
        placeholder="Szukaj użytkowników lub grup..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />

      <div className="results-list">
        {searchRes.length > 0
          ? searchRes.slice(0, 10).map((res) => (
              <div key={`${res.type}-${res.value.id}`} className="search-item">
                {res.type === "user" ? (
                  <Link href={`/profile/${res.value.id}`}>
                    👤 {res.value.name} {res.value.surname}
                  </Link>
                ) : (
                  <Link href={`/group/${res.value.id}`}>
                    👥 {res.value.name}
                  </Link>
                )}
              </div>
            ))
          : query && <p>No results found</p>}
      </div>
    </div>
  );
}

// return (
//   <div className="search-container">
//     <input
//       type="search"
//       placeholder="Szukaj..."
//       value={query}
//       onChange={(e) => setQuery(e.target.value)}
//     />

//     <div className="results-list">
//       {/* SEKCJA UŻYTKOWNIKÓW */}
//       {searchRes.some((r) => r.type === "user") && (
//         <div className="category">
//           <h3>Użytkownicy</h3>
//           {searchRes
//             .filter((r) => r.type === "user")
//             .map((res) => (
//               <div key={res.value.id} className="search-item">
//                 ...
//               </div>
//             ))}
//         </div>
//       )}

//       {/* SEKCJA GRUP */}
//       {searchRes.some((r) => r.type === "group") && (
//         <div className="category">
//           <h3>Grupy</h3>
//           {searchRes
//             .filter((r) => r.type === "group")
//             .map((res) => (
//               <div key={res.value.id} className="search-item">
//                 ...
//               </div>
//             ))}
//         </div>
//       )}
//     </div>
//   </div>
// );
