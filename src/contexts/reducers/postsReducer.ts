import { useReducer, ActionDispatch } from "react";
import { Post, Comment } from "@/types";

type PostsState = {
  posts: Post[];
  isLoading: boolean;
  offset: number;
  hasMore: boolean;
  sessionTimestamp: number;
  userId?: string;
};

export type PostsAction =
  | { type: "LOAD_MORE_POSTS"; payload: { posts: Post[]; hasMore: boolean } }
  | { type: "BLOCK_POST"; payload: string }
  | { type: "OPTIMISTIC_LIKE"; payload: { postId: string; userId: string } }
  | { type: "ROLLBACK_LIKE"; payload: { postId: string; userId: string } }
  | { type: "OPTIMISTIC_UNLIKE"; payload: { postId: string; userId: string } }
  | { type: "ROLLBACK_UNLIKE"; payload: { postId: string; userId: string } }
  | {
      type: "OPTIMISTIC_COMMENT";
      payload: { postId: string; comment: Comment };
    }
  | { type: "ROLLBACK_COMMENT"; payload: { postId: string; commentId: string } }
  | { type: "RESET_POSTS" }
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "INCREASE_OFFSET"; payload: number }
  | { type: "DECREASE_OFFSET"; payload: number }
  | { type: "SET_OFFSET"; payload: number }
  | { type: "SET_SESSION_TIMESTAMP"; payload: number }
  | { type: "SET_USER_ID"; payload: string | undefined }
  | {
      type: "OPTIMISTIC_POLL_VOTE";
      payload: { postId: string; userId: string; optionId: string };
    }
  | {
      type: "ROLLBACK_POLL_VOTE";
      payload: { postId: string; userId: string; optionId: string };
    };

function postsReducer(state: PostsState, action: PostsAction): PostsState {
  switch (action.type) {
    case "LOAD_MORE_POSTS": {
      const { posts: newPosts, hasMore } = action.payload;
      if (newPosts.length === 0) {
        return { ...state, isLoading: false, hasMore: false };
      }
      const existingIds = new Set(state.posts.map((p) => p.id));
      const uniqueNew = newPosts.filter((p) => !existingIds.has(p.id));
      const newOffset =
        state.offset === 0 ? newPosts.length : state.offset + uniqueNew.length;
      return {
        ...state,
        posts: state.offset === 0 ? newPosts : [...state.posts, ...uniqueNew],
        hasMore,
        isLoading: false,
        offset: newOffset,
      };
    }

    case "BLOCK_POST": {
      const numberBlocked = state.posts.filter(
        (p) => p.id === action.payload
      ).length;
      return {
        ...state,
        posts: state.posts.filter((p) => p.id !== action.payload),
        offset: state.offset - numberBlocked,
      };
    }

    case "OPTIMISTIC_LIKE":
    case "ROLLBACK_UNLIKE":
      return {
        ...state,
        posts: state.posts.map((p) =>
          p.id === action.payload.postId &&
          !p.likes.includes(action.payload.userId)
            ? { ...p, likes: [...p.likes, action.payload.userId] }
            : p
        ),
      };

    case "OPTIMISTIC_UNLIKE":
    case "ROLLBACK_LIKE":
      return {
        ...state,
        posts: state.posts.map((p) =>
          p.id === action.payload.postId &&
          p.likes.includes(action.payload.userId)
            ? {
                ...p,
                likes: p.likes.filter((id) => id !== action.payload.userId),
              }
            : p
        ),
      };

    case "OPTIMISTIC_COMMENT":
      return {
        ...state,
        posts: state.posts.map((p) =>
          p.id === action.payload.postId
            ? {
                ...p,
                comments: [
                  ...p.comments,
                  {
                    id: action.payload.comment.id,
                    authorId: action.payload.comment.authorId,
                    content: action.payload.comment.content,
                    createdAt: action.payload.comment.createdAt,
                  },
                ],
              }
            : p
        ),
      };

    case "ROLLBACK_COMMENT":
      return {
        ...state,
        posts: state.posts.map((p) =>
          p.id === action.payload.postId
            ? {
                ...p,
                comments: p.comments.filter(
                  (c) => c.id !== action.payload.commentId
                ),
              }
            : p
        ),
      };

    case "OPTIMISTIC_POLL_VOTE": {
      const { postId, userId, optionId } = action.payload;
      return {
        ...state,
        posts: state.posts.map((post) => {
          if (post.id !== postId || !post.pollOptions) return post;
          const pollOptions = post.pollOptions.map((opt) =>
            opt.id === optionId
              ? {
                  ...opt,
                  votes: opt.votes.includes(userId)
                    ? opt.votes
                    : [...opt.votes, userId],
                }
              : {
                  ...opt,
                  votes: opt.votes.filter((v) => v !== userId),
                }
          );
          return { ...post, pollOptions };
        }),
      };
    }

    case "ROLLBACK_POLL_VOTE": {
      const { postId, userId, optionId } = action.payload;
      return {
        ...state,
        posts: state.posts.map((post) => {
          if (post.id !== postId || !post.pollOptions) return post;
          const pollOptions = post.pollOptions.map((opt) =>
            opt.id === optionId
              ? { ...opt, votes: opt.votes.filter((vote) => vote !== userId) }
              : opt
          );
          return { ...post, pollOptions };
        }),
      };
    }

    case "RESET_POSTS":
      return {
        ...state,
        posts: [],
        offset: 0,
        hasMore: true,
        isLoading: false,
      };

    case "SET_LOADING":
      return { ...state, isLoading: action.payload };

    case "INCREASE_OFFSET":
      return { ...state, offset: state.offset + action.payload };

    case "DECREASE_OFFSET":
      return { ...state, offset: state.offset - action.payload };

    case "SET_OFFSET":
      return { ...state, offset: action.payload };

    case "SET_SESSION_TIMESTAMP":
      return { ...state, sessionTimestamp: action.payload };

    case "SET_USER_ID":
      return { ...state, userId: action.payload };

    default:
      return state;
  }
}

export function usePostsReducer() {
  const reducer: [PostsState, ActionDispatch<[action: PostsAction]>] =
    useReducer(postsReducer, {
      posts: [],
      isLoading: false,
      offset: 0,
      hasMore: true,
      sessionTimestamp: Date.now(),
      userId: undefined,
    });

  return reducer;
}
