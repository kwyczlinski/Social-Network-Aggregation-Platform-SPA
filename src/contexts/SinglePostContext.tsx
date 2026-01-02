"use client";
import React, {
  createContext,
  use,
  useState,
  ReactNode,
  useEffect,
} from "react";
import { Post } from "@/types/types";

type SinglePostContextType = {
  post: Post;
  setPost: React.Dispatch<React.SetStateAction<Post>>;
};

const SinglePostContext = createContext<SinglePostContextType | null>(null);

export const SinglePostProvider = ({
  children,
  initialPost,
}: {
  children: ReactNode;
  initialPost: Post;
}) => {
  const [post, setPost] = useState<Post>(initialPost);

  useEffect(() => {
    setPost(initialPost);
  }, [initialPost]);

  return (
    <SinglePostContext.Provider value={{ post, setPost }}>
      {children}
    </SinglePostContext.Provider>
  );
};

export function useSinglePostCtx() {
  const context = use(SinglePostContext);
  if (!context) {
    throw new Error(
      "useSinglePostCtx must be used within a SinglePostProvider"
    );
  }
  return context;
}
