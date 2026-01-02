import { SinglePostProvider } from "@/contexts/SinglePostContext";
import { useUserCtx } from "@/contexts/UserContext";
import { PostContent } from "@/components/post/PostContent";
import { PostTopBar } from "@/components/post/PostTopBar";
import { Post } from "@/types/types";
import { PostFooter } from "@/components/post/PostFooter";

export function PostItem({ post: initialPost }: { post: Post }) {
  const { session_token } = useUserCtx();
  if (!session_token) return null;

  return (
    <SinglePostProvider initialPost={initialPost}>
      <div>
        <PostTopBar />
        <PostContent />

        <PostFooter />
      </div>
    </SinglePostProvider>
  );
}
