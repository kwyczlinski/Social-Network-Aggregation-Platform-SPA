import { useSinglePostCtx } from "@/contexts/SinglePostContext";
import { useUserCtx } from "@/contexts/UserContext";
import { useActions } from "@/hooks/useActions";
import { useMemo, useState } from "react";
import { db } from "@/lib/db";
import { ProfilePicture } from "@/components/profile/ProfilePicture";
import styles from "./PostFooter.module.scss";

export function PostFooter() {
  const [showComments, setShowComments] = useState(false);

  return (
    <div className={styles.footerContainer}>
      <PostActions
        showComments={showComments}
        setShowComments={setShowComments}
      />
      {showComments && <CommentDropdown />}
      <AddCommentForm onCommentAdded={() => setShowComments(true)} />
    </div>
  );
}

const PostActions = ({ showComments, setShowComments }: any) => {
  const { post } = useSinglePostCtx();
  return (
    <div className={styles.actionsRow}>
      <LikeButton />
      <button
        className={styles.buttonBase}
        onClick={() => setShowComments(!showComments)}
      >
        <span style={{ fontSize: "1.05em" }}>💬</span>
        <span className={styles.commentTriggerText}>
          {post.comments.length}
        </span>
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
    <button
      className={styles.buttonBase}
      onClick={() => optHandleLike(post.id, isLiked)}
    >
      <span className={styles.likeIcon}>{isLiked ? "❤️" : "🤍"}</span>
      <span className={styles.commentTriggerText}>{post.likes.length}</span>
    </button>
  );
};

const AddCommentForm = ({ onCommentAdded }: any) => {
  const { userId } = useUserCtx();
  const { post } = useSinglePostCtx();
  const { optHandleComment } = useActions();
  const [comment, setComment] = useState("");

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comment.trim()) return;
    if (optHandleComment({ postId: post.id, content: comment })) {
      setComment("");
      onCommentAdded?.();
    }
  };

  return (
    <form
      onSubmit={handleAddComment}
      className={styles.commentForm}
      autoComplete="off"
    >
      <input
        className={styles.inputField}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder="Add a comment..."
        disabled={!userId}
      />
      <button
        className={styles.submitButton}
        type="submit"
        disabled={!userId || !comment.trim()}
      >
        Comment
      </button>
    </form>
  );
};

const CommentDropdown = () => {
  const { post } = useSinglePostCtx();
  const { userId } = useUserCtx();
  const sortedComments = useMemo(
    () => [...post.comments].sort((a, b) => b.createdAt - a.createdAt),
    [post.comments]
  );

  return (
    <div className={styles.commentDropdown}>
      {post.comments.length === 0 ? (
        <div className={styles.timestamp}>No comments yet.</div>
      ) : (
        sortedComments.map((comment) => {
          const author = db.getUser(comment.authorId);
          return (
            <div key={comment.id} className={styles.commentItem}>
              <span className="flex-shrink-0 mt-0.5">
                {author && <ProfilePicture user={author} />}
              </span>
              <div className={styles.commentContentWrapper}>
                <span className={styles.authorName}>
                  {comment.authorId === userId
                    ? "You"
                    : `${author?.name} ${author?.surname}`}
                </span>
                <span className={styles.commentBody}>{comment.content}</span>
                <span className={styles.timestamp}>
                  {new Date(comment.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
