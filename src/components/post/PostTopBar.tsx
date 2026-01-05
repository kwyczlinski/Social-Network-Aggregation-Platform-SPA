import { db } from "@/lib/db";
import Link from "next/link";
import { useSinglePostCtx } from "@/contexts/SinglePostContext";
import { ProfilePicture } from "@/components/profile/ProfilePicture";
import styles from "./PostTopBar.module.scss";

export const PostTopBar = () => {
  const { post } = useSinglePostCtx();

  const visibility = post.isPublic ? "🌍 Public" : "🌐 Your Network";
  const visibilityTitle = post.isPublic
    ? "Public post"
    : "Post from your friends and followed";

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
