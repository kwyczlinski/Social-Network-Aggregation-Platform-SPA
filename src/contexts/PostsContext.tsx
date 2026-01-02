import React, {
  createContext,
  useReducer,
  use,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import { postsReducer } from "@/contexts/reducers/postsReducer";
import { Post } from "@/types/types";
import { useUserCtx } from "@/contexts/UserContext";
import { db } from "@/lib/db";
import { PostsAction } from "@/contexts/reducers/postsReducer";

type PostsState = {
  posts: Post[];
  isLoading: boolean;
  offset: number;
  sessionTimestamp: number;
};

type PostsContextType = {
  state: PostsState;
  dispatch: React.Dispatch<PostsAction>;
  loadMorePosts: () => void;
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
    sessionTimestamp: Date.now(),
  });

  const amount = 10;

  const loadMorePosts = useCallback(() => {
    if (state.isLoading) return;

    dispatch({ type: "SET_LOADING", payload: true });

    setTimeout(() => {
      if (!session_token) return;
      const newPosts = db.getFeed({
        session_token,
        amount,
        offset: state.offset,
        timestamp: state.sessionTimestamp,
      });

      dispatch({ type: "LOAD_MORE_POSTS", payload: newPosts });
      dispatch({ type: "SET_OFFSET", payload: state.offset + newPosts.length });
      dispatch({ type: "SET_LOADING", payload: false });
    }, 150);
  }, [session_token, state.isLoading, state.offset, state.sessionTimestamp]);

  // obsługa zdarzenia zablokowania posta
  useEffect(() => {
    const handlePostBlocked = (event: any) =>
      dispatch({ type: "BLOCK_POST", payload: event.detail.postId });

    window.addEventListener("postBlocked", handlePostBlocked);

    return () => window.removeEventListener("postBlocked", handlePostBlocked);
  }, []);

  const contextValue = useMemo(
    () => ({
      state,
      dispatch,
      loadMorePosts,
    }),
    [state, loadMorePosts]
  );

  return (
    <PostsContext.Provider value={contextValue}>
      {children}
    </PostsContext.Provider>
  );
};

export function usePostsCtx() {
  const context = use(PostsContext);
  if (!context) {
    throw new Error("usePostsCtx must be used within a PostsProvider");
  }
  return context;
}
