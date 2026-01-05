import { SinglePostProvider } from "@/contexts/SinglePostContext";
import { useUserCtx } from "@/contexts/UserContext";
import { PostContent } from "@/components/post/PostContent";
import { PostTopBar } from "@/components/post/PostTopBar";
import { PostFooter } from "@/components/post/PostFooter";
import { Post } from "@/types/types";
import styles from "./PostItem.module.scss";

export function PostItem({ post: initialPost }: { post: Post }) {
  const { session_token } = useUserCtx();

  // Guard clause for auth
  if (!session_token) return null;

  return (
    <SinglePostProvider initialPost={initialPost}>
      <article className={styles.postContainer}>
        <PostTopBar />
        <PostContent />
        <PostFooter />
      </article>
    </SinglePostProvider>
  );
}
