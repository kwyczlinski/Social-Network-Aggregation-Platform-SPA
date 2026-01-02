import { db } from "@/lib/db";
import Link from "next/link";
import { useSinglePostCtx } from "@/contexts/SinglePostContext";

export const PostTopBar = () => {
  const { post } = useSinglePostCtx();

  const visibility = post.isPublic ? "🌍 Public" : "👥 Friend";
  const author = db.getUser(post.authorId);
  const displayName = author ? `${author.name} ${author.surname}` : "Unknown";

  return (
    <div>
      {author ? (
        <Link href={`/profile/${post.authorId}`}>
          <span>{`Posted by ${displayName}`}</span>
        </Link>
      ) : (
        <div>
          <span>{`Posted by ${displayName}`}</span>
        </div>
      )}
      <span>{visibility}</span>
      <span> {new Date(post.createdAt).toLocaleString()}</span>
    </div>
  );
};
