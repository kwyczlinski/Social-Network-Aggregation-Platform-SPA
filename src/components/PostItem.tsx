import { Post } from "@/types/types";

export const PostItem = ({ post }: { post: Post }) => <div>{post.content}</div>;
