import { db } from "@/lib/db";
import { useEffect, useReducer } from "react";
import { PostItem } from "@/components/PostItem";
import { useUserCtx } from "@/contexts/UserContext";
import { Virtuoso } from "react-virtuoso";
import { Spinner } from "@/components/Spinner";
import { postsReducer } from "@/contexts/reducers/postsReducer";
// import { PostItem } from "../../saved/PostItem";

export function InfiniteScroll() {
  const { session_token } = useUserCtx();
  const amount = 10;

  const [state, dispatch] = useReducer(postsReducer, {
    posts: [],
    isLoading: false,
    offset: 0,
    sessionTimestamp: Date.now(),
  });

  const loadMorePosts = () => {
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
  };

  // ustawia bazowe wartości po refreshu
  useEffect(() => {
    dispatch({ type: "RESET_POSTS" });

    session_token && loadMorePosts();
  }, [session_token]);

  // obsługa zdarzenia zablokowania posta
  useEffect(() => {
    const handlePostBlocked = (event: any) =>
      dispatch({ type: "BLOCK_POST", payload: event.detail.postId });

    window.addEventListener("postBlocked", handlePostBlocked);

    return () => window.removeEventListener("postBlocked", handlePostBlocked);
  }, []);

  return (
    <Virtuoso
      useWindowScroll
      data={state.posts}
      endReached={loadMorePosts}
      computeItemKey={(index, post) => `${post.id}${index}`}
      itemContent={(index, post) => <PostItem post={post} />}
      components={{
        Footer: () => (
          <div style={{ minHeight: "48px" }}>
            {state.isLoading && <Spinner />}
          </div>
        ),
      }}
    />
  );
}
