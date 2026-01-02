import { useSinglePostCtx } from "@/contexts/SinglePostContext";
import { useUserCtx } from "@/contexts/UserContext";
import { useActions } from "@/hooks/useActions";
import { useMemo, useState } from "react";
import { Comment } from "@/types/types";
import { db } from "@/lib/db";

export function PostFooter() {
  const [showComments, setShowComments] = useState(false);

  return (
    <div>
      <PostActions
        showComments={showComments}
        setShowComments={setShowComments}
      />
      {showComments && <CommentDropdown />}
      <AddCommentForm onCommentAdded={() => setShowComments(true)} />
    </div>
  );
}

const PostActions = ({
  showComments,
  setShowComments,
}: {
  showComments: boolean;
  setShowComments: (show: boolean) => void;
}) => {
  const { post } = useSinglePostCtx();
  return (
    <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
      <LikeButton />
      <button onClick={() => setShowComments(!showComments)}>
        💬 {post.comments.length}
      </button>
    </div>
  );
};

const LikeButton = () => {
  const { userId } = useUserCtx();
  const { post } = useSinglePostCtx();
  const { optHandleLike } = useActions();

  const isLiked = userId ? post.likes.includes(userId) : false;

  return (
    <button onClick={() => optHandleLike(post.id, isLiked)}>
      {isLiked ? "❤️" : "🤍"} {post.likes.length}
    </button>
  );
};

const AddCommentForm = ({
  onCommentAdded,
}: {
  onCommentAdded?: () => void;
}) => {
  const { userId } = useUserCtx();
  const { post } = useSinglePostCtx();
  const { optHandleComment } = useActions();

  const [comment, setComment] = useState("");
  const [addingComment, setAddingComment] = useState(false);

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (comment.trim() === "") return;
    setAddingComment(true);
    const success = optHandleComment({ postId: post.id, content: comment });
    if (success) {
      setComment("");
      if (onCommentAdded) onCommentAdded();
    }
    setAddingComment(false);
  };

  return (
    <form onSubmit={handleAddComment}>
      <input
        type="text"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Add a comment..."
        disabled={!userId}
      />
      <button
        type="submit"
        disabled={!userId || !comment.trim() || addingComment}
      >
        Comment
      </button>
    </form>
  );
};

const CommentDropdown = () => {
  const { post } = useSinglePostCtx();
  const { userId } = useUserCtx();

  const sortedComments = useMemo(() => {
    return [...post.comments].sort((a, b) => b.createdAt - a.createdAt);
  }, [post.comments]);

  return (
    <div>
      {post.comments.length === 0 ? (
        <div>No comments yet.</div>
      ) : (
        sortedComments.map((comment) => {
          const author = db.getUser(comment.authorId);
          const authorName = author
            ? `${author.name} ${author.surname}`
            : "Undefined";

          return (
            <div key={comment.id}>
              <span>{comment.authorId === userId ? "You" : authorName}</span>
              <span>{comment.content}</span>
              <span>{new Date(comment.createdAt).toLocaleTimeString([])}</span>
            </div>
          );
        })
      )}
    </div>
  );
};
