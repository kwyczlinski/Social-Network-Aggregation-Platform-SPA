"use client";

import React, {
  createContext,
  useReducer,
  use,
  useCallback,
  useMemo,
} from "react";
import { postsReducer } from "@/contexts/reducers/postsReducer";
import { Post } from "@/types/types";
import { useUserCtx } from "@/contexts/UserContext";
import { db } from "@/lib/db";
import { PostsAction } from "@/contexts/reducers/postsReducer";
import { useLSEvent } from "@/hooks/useLSEvent";

type PostsState = {
  posts: Post[];
  isLoading: boolean;
  offset: number;
  hasMore: boolean;
  sessionTimestamp: number;
  userId?: string;
};

type PostsContextType = {
  state: PostsState;
  dispatch: React.Dispatch<PostsAction>;
  loadMorePosts: (opts?: { userId?: string }) => void;
  setUserId: (id?: string) => void;
};

const PostsContext = createContext<PostsContextType | undefined>(undefined);

export const PostsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { session_token } = useUserCtx();
  const [state, dispatch] = useReducer(postsReducer, {
    posts: [],
    isLoading: false,
    offset: 0,
    hasMore: true,
    sessionTimestamp: Date.now(),
    userId: undefined,
  });

  const amount = 10;

  const setUserId = useCallback((id?: string) => {
    dispatch({ type: "RESET_POSTS" });
    dispatch({ type: "SET_USER_ID", payload: id });
    dispatch({ type: "SET_SESSION_TIMESTAMP", payload: Date.now() });
  }, []);

  const loadMorePosts = useCallback(
    (options?: { userId?: string }) => {
      const isResetting = options && Object.hasOwn(options, "userId");

      // 1. Blokada: Jeśli już ładuje lub brak więcej danych (i to nie reset)
      if (!isResetting && (state.isLoading || !state.hasMore)) {
        return;
      }

      if (!session_token) return;

      dispatch({ type: "SET_LOADING", payload: true });

      try {
        const userIdToUse = isResetting ? options.userId : state.userId;
        const currentOffset = isResetting ? 0 : state.offset;
        const timestampToUse = isResetting
          ? Date.now()
          : state.sessionTimestamp;

        let posts: Post[] = [];

        if (userIdToUse) {
          posts = db.getUserPosts({
            session_token,
            userId: userIdToUse,
            amount,
            offset: currentOffset,
            timestamp: timestampToUse,
          }) as Post[];
        } else {
          posts = db.getFeed({
            session_token,
            amount,
            offset: currentOffset,
            timestamp: timestampToUse,
          }) as Post[];
        }

        const hasMore = posts.length === amount;

        if (isResetting) {
          dispatch({ type: "SET_SESSION_TIMESTAMP", payload: timestampToUse });
          dispatch({ type: "SET_USER_ID", payload: options.userId });
        }

        // TYLKO JEDEN DISPATCH - Reducer zajmie się resztą (offsetem i loadingiem)
        dispatch({
          type: "LOAD_MORE_POSTS",
          payload: { posts, hasMore },
        });
      } catch (error) {
        console.error("Błąd bazy danych:", error);
        dispatch({ type: "SET_LOADING", payload: false });
      }
    },
    [
      state.isLoading,
      state.hasMore,
      state.offset,
      state.userId,
      session_token,
      state.sessionTimestamp,
    ]
  );

  useLSEvent("postBlocked", (data) => {
    if (data?.postId) {
      dispatch({ type: "BLOCK_POST", payload: data.postId });
    }
  });

  const contextValue = useMemo(
    () => ({ state, dispatch, loadMorePosts, setUserId }),
    [state, loadMorePosts, setUserId]
  );

  return (
    <PostsContext.Provider value={contextValue}>
      {children}
    </PostsContext.Provider>
  );
};

export function usePostsCtx() {
  const context = use(PostsContext);
  if (!context)
    throw new Error("usePostsCtx must be used within a PostsProvider");
  return context;
}
