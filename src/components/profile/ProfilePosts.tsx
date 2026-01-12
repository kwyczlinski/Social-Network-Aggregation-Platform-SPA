"use client";

import { useEffect } from "react";
import { Virtuoso } from "react-virtuoso";
import { usePostsCtx } from "@/contexts/PostsContext";
import { PostItem } from "@/components/post";
import { Spinner } from "@/components/Spinner";
import styles from "./ProfilePosts.module.scss";

export function ProfilePosts({ userId }: { userId: string }) {
  const { state, loadMorePosts, setUserId } = usePostsCtx();

  useEffect(() => {
    // aktualizacja id oglądanego profilu jeśli się zmienił
    if (userId && state.userId !== userId) {
      setUserId(userId);
      loadMorePosts({ userId });
    }
  }, [userId, state.userId, setUserId, loadMorePosts]);

  const isSyncing = state.userId !== userId;

  if (state.isLoading || isSyncing) {
    return <div className={styles.loadingText}>Loading...</div>;
  }

  const posts = state.posts.filter((p) => !p.isBlocked);

  if (posts.length === 0) {
    return (
      <div className={styles.statusMessage}>
        This user does not have any posts.
      </div>
    );
  }

  return (
    <Virtuoso
      useWindowScroll
      data={posts}
      endReached={() => {
        if (state.isLoading || (!state.hasMore && state.userId === userId))
          return;
        loadMorePosts({ userId });
      }}
      computeItemKey={(index, post) => post.id}
      itemContent={(index, post) => (
        <div style={{ paddingBottom: "1rem" }}>
          <PostItem post={post} />
        </div>
      )}
      components={{
        Footer: () => (
          <div className={styles.footerSpinner}>
            {state.isLoading && <Spinner />}
          </div>
        ),
      }}
    />
  );
}
