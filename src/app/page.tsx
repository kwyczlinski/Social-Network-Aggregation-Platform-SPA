"use client";

// ########################## Development
if (process.env.NODE_ENV === "development") {
  import("../../development-testing/populateLocalStorage");
}

import { Navbar } from "@/components/navbar/Navbar";
import { LoginGuard } from "@/components/guards/LoginGuard";
import { InfiniteScroll } from "@/components/InfiniteScroll";
import { PostsProvider } from "@/contexts/PostsContext";

export default function Home() {
  return (
    <main>
      <LoginGuard>
        <PostsProvider>
          <Navbar />
          <InfiniteScroll />
        </PostsProvider>
      </LoginGuard>
    </main>
  );
}
