"use client";

// ########################## Development
if (process.env.NODE_ENV === "development") {
  import("../../development-testing/populateLocalStorage");
}

import { Navbar } from "@/components/navbar/Navbar";
import { LoginGuard } from "@/components/providers/LoginGuard";
import { InfiniteScroll } from "@/components/InfiniteScroll";

export default function Home() {
  return (
    <main>
      <LoginGuard>
        <Navbar />
        <div>
          <h1>Witaj!</h1>
          <InfiniteScroll />
        </div>
      </LoginGuard>
    </main>
  );
}
