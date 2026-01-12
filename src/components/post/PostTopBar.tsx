import { db } from "@/lib/db";
import Link from "next/link";
import { useSinglePostCtx } from "@/contexts/SinglePostContext";
import { ProfilePicture } from "@/components/ProfilePicture";
import styles from "./PostTopBar.module.scss";
import { useUserCtx } from "@/contexts/UserContext";

export const PostTopBar = () => {
  const { post } = useSinglePostCtx();
  const { userId } = useUserCtx();

  const user = db.getUser(userId);

  if (!user) return;

  const visibility = user.followedIds.includes(post.authorId)
    ? "🌐 Your Network"
    : "🌍 Public";
  const visibilityTitle = user.followedIds.includes(post.authorId)
    ? "Post from your friends and followed"
    : "Public post";

  const author = db.getUser(post.authorId);
  const displayName = author ? `${author.name} ${author.surname}` : "Unknown";

  return (
    <div className={styles.topBar}>
      {author ? (
        <Link href={`/profile/${post.authorId}`}>
          <ProfilePicture user={author} />
        </Link>
      ) : null}

      <div className={styles.infoColumn}>
        <div className={styles.metaRow}>
          {author ? (
            <Link
              href={`/profile/${post.authorId}`}
              className={styles.authorLink}
            >
              {displayName}
            </Link>
          ) : (
            <span className={styles.authorLink}>{displayName}</span>
          )}

          <span title={visibilityTitle} className={styles.visibility}>
            {visibility}
          </span>

          <span className={styles.timestamp}>
            {new Date(post.createdAt).toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
};
