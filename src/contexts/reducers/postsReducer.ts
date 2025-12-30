import { Post } from "@/types/types";

type PostsState = {
  posts: Post[];
  isLoading: boolean;
  offset: number;
  sessionTimestamp: number;
};

type PostsAction =
  | { type: "LOAD_MORE_POSTS"; payload: Post[] }
  | { type: "BLOCK_POST"; payload: string }
  | { type: "OPTIMISTIC_LIKE"; payload: { postId: string; userId: string } }
  | { type: "ROLLBACK_LIKE"; payload: { postId: string; userId: string } }
  | { type: "OPTIMISTIC_UNLIKE"; payload: { postId: string; userId: string } }
  | { type: "ROLLBACK_UNLIKE"; payload: { postId: string; userId: string } }
  | {
      type: "OPTIMISTIC_COMMENT";
      payload: {
        postId: string;
        comment: {
          id: string;
          userId: string;
          content: string;
          date: string;
        };
      };
    }
  | {
      type: "ROLLBACK_COMMENT";
      payload: {
        postId: string;
        commentId: string;
      };
    }
  | { type: "RESET_POSTS" }
  | { type: "SET_LOADING"; payload: boolean }
  | { type: "INCREASE_OFFSET"; payload: number }
  | { type: "DECREASE_OFFSET"; payload: number }
  | { type: "SET_OFFSET"; payload: number }
  | { type: "SET_SESSION_TIMESTAMP"; payload: number };

export function postsReducer(
  state: PostsState,
  action: PostsAction
): PostsState {
  switch (action.type) {
    case "LOAD_MORE_POSTS": {
      const existingIds = new Set(state.posts.map((p) => p.id));
      const uniqueNew = action.payload.filter((p) => !existingIds.has(p.id));
      return {
        ...state,
        posts: [...state.posts, ...uniqueNew],
      };
    }

    case "BLOCK_POST": {
      // posty mogą się zapętlić, zmiana offsetu o liczbę postów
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
            ? {
                ...p,
                likes: [...p.likes, action.payload.userId],
              }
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

    case "OPTIMISTIC_COMMENT": {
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
                    userId: action.payload.comment.userId,
                    content: action.payload.comment.content,
                    date: action.payload.comment.date,
                  },
                ],
              }
            : p
        ),
      };
    }

    case "ROLLBACK_COMMENT": {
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
    }

    case "RESET_POSTS":
      // Ustawiamy posts na pustą tablicę i offset na zero (po refreshu)
      return {
        ...state,
        posts: [],
        offset: 0,
      };

    case "SET_LOADING":
      return {
        ...state,
        isLoading: action.payload,
      };

    case "INCREASE_OFFSET":
      return {
        ...state,
        offset: state.offset + action.payload,
      };

    case "DECREASE_OFFSET":
      return {
        ...state,
        offset: state.offset - action.payload,
      };

    case "SET_OFFSET":
      return {
        ...state,
        offset: action.payload,
      };

    case "SET_SESSION_TIMESTAMP":
      return {
        ...state,
        sessionTimestamp: action.payload,
      };

    default:
      return state;
  }
}
