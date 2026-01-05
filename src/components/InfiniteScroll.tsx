"use client";

import { useCallback, useEffect, useRef } from "react";
import { PostItem } from "@/components/post/PostItem";
import { useUserCtx } from "@/contexts/UserContext";
import { Virtuoso } from "react-virtuoso";
import { Spinner } from "@/components/Spinner";
import { usePostsCtx } from "@/contexts/PostsContext";
import styles from "./InfiniteScroll.module.scss";

export function InfiniteScroll() {
  const { session_token } = useUserCtx();
  const { state, loadMorePosts, setUserId } = usePostsCtx();
  const isPending = useRef(false);

  useEffect(() => {
    if (state.userId !== undefined) {
      setUserId(undefined);
    }
  }, []);

  useEffect(() => {
    if (
      !session_token ||
      state.posts.length > 0 ||
      state.isLoading ||
      !state.hasMore
    )
      return;

    isPending.current = true;
    loadMorePosts();
    setTimeout(() => {
      isPending.current = false;
    }, 500);
  }, [
    session_token,
    state.posts.length,
    state.isLoading,
    state.hasMore,
    loadMorePosts,
  ]);

  const handleEndReached = useCallback(() => {
    if (isPending.current || state.isLoading || !state.hasMore) return;

    isPending.current = true;
    setTimeout(() => {
      loadMorePosts();
      setTimeout(() => {
        isPending.current = false;
      }, 200);
    }, 0);
  }, [state.isLoading, state.hasMore, loadMorePosts]);

  return (
    <Virtuoso
      useWindowScroll
      data={state.posts}
      increaseViewportBy={800}
      endReached={handleEndReached}
      computeItemKey={(index, post) => post.id}
      itemContent={(index, post) => (
        <div className={styles.itemWrapper}>
          <PostItem post={post} />
        </div>
      )}
      components={{
        Footer: () => (
          <div className={styles.footerLoader}>
            {state.isLoading && <Spinner />}
          </div>
        ),
      }}
    />
  );
}
