import { useEffect } from "react";
import { PostItem } from "@/components/post/PostItem";
import { useUserCtx } from "@/contexts/UserContext";
import { Virtuoso } from "react-virtuoso";
import { Spinner } from "@/components/Spinner";
import { usePostsCtx } from "@/contexts/PostsContext";

export function InfiniteScroll() {
  const { session_token } = useUserCtx();
  const { state, dispatch, loadMorePosts } = usePostsCtx();
  // ustawia bazowe wartości po refreshu
  useEffect(() => {
    dispatch({ type: "RESET_POSTS" });

    session_token && loadMorePosts();
  }, [session_token]);

  return (
    <Virtuoso
      useWindowScroll
      data={state.posts}
      endReached={loadMorePosts}
      computeItemKey={(index, post) => `${post.id}${index}`}
      itemContent={(index, post) => <PostItem post={post} />}
      components={{
        Footer: () => (
          // minHeight zabezpiecza feed przed "skakaniem" gdy pojawia się spinner
          <div style={{ minHeight: "48px" }}>
            {state.isLoading && <Spinner />}
          </div>
        ),
      }}
    />
  );
}
