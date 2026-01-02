import { db } from "@/lib/db";
import { useUserCtx } from "@/contexts/UserContext";
import { toast } from "react-toastify";
import { usePostsCtx } from "@/contexts/PostsContext";
import { Comment } from "@/types/types";

export function useActions() {
  const { session_token, userId } = useUserCtx();
  const { state, dispatch, loadMorePosts } = usePostsCtx();

  const optHandleLike = (postId: string, isLiked: boolean) => {
    if (!session_token || !userId) {
      toast.error("You have to be logged in to vote", {
        toastId: "login-error",
      });
      return;
    }
    const action = isLiked ? "unlike" : "like";

    dispatch({
      type: isLiked ? "OPTIMISTIC_UNLIKE" : "OPTIMISTIC_LIKE",
      payload: { postId, userId },
    });

    try {
      const success = db.updatePostLike({
        session_token,
        postId,
        action: action,
      });

      if (!success) {
        throw new Error(isLiked ? "Could not unlike" : "Could not like");
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "An error occurred";
      toast.error(errorMessage, {
        toastId: "like-error",
      });
      dispatch({
        type: isLiked ? "ROLLBACK_UNLIKE" : "ROLLBACK_LIKE",
        payload: { postId, userId },
      });
    }
  };

  const optHandleComment = ({
    postId,
    content,
  }: {
    postId: string;
    content: string;
  }): boolean => {
    if (!session_token || !userId) {
      toast.error("You have to be logged in to vote", {
        toastId: "login-error",
      });
      return false;
    }

    // chwilowa wersja komentarza dla aktualnej sesji
    const comment: Comment = {
      id: `tmp-c-${Date.now()}`,
      authorId: userId,
      content: content,
      createdAt: Date.now(),
    };

    dispatch({
      type: "OPTIMISTIC_COMMENT",
      payload: {
        postId,
        comment,
      },
    });

    try {
      const success = db.addPostComment({
        session_token,
        postId,
        content: comment.content,
      });
      if (!success) throw new Error("Could not add a comment");
      return true;
    } catch (err) {
      dispatch({
        type: "ROLLBACK_COMMENT",
        payload: {
          postId,
          commentId: comment.id,
        },
      });
      return false;
    }
  };

  const optPollVote = (postId: string, optionId: string) => {
    if (!session_token || !userId) {
      toast.error("You have to be logged in to vote", {
        toastId: "login-error",
      });
      return;
    }

    dispatch({
      type: "OPTIMISTIC_POLL_VOTE",
      payload: {
        postId,
        userId,
        optionId,
      },
    });

    try {
      const success = db.pollVote({
        session_token,
        postId,
        optionId,
      });

      if (!success) throw new Error("optimistic poll vote failed");
    } catch (err) {
      dispatch({
        type: "ROLLBACK_POLL_VOTE",
        payload: {
          postId,
          userId,
          optionId,
        },
      });

      toast.error("Failed to vote", {
        toastId: "poll-error",
      });
    }
  };

  return {
    optHandleLike: optHandleLike,
    optHandleComment: optHandleComment,
    optPollVote: optPollVote,
  };
}
