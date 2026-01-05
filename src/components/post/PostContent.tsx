import { useSinglePostCtx } from "@/contexts/SinglePostContext";
import { PollPost } from "@/components/post/PollPost";
import styles from "./PostContent.module.scss";

export function PostContent() {
  const { post } = useSinglePostCtx();

  switch (post.type) {
    case "TEXT":
      return <TextPost content={post.content} />;
    case "IMAGE":
      return post.link ? (
        <ImagePost content={post.content} link={post.link} />
      ) : (
        <TextPost content={post.content} />
      );
    case "VIDEO":
      return post.link ? (
        <VideoPost content={post.content} link={post.link} />
      ) : (
        <TextPost content={post.content} />
      );
    case "POLL":
      return <PollPost />;
    default:
      return null;
  }
}

const TextPost = ({ content }: { content: string }) => (
  <div className={styles.postContainer}>
    <div className={styles.textContent}>{content}</div>
  </div>
);

const ImagePost = ({ content, link }: { content: string; link: string }) => (
  <div className={styles.postContainer}>
    <img
      src={link}
      alt="Obrazek w poście"
      className={`${styles.mediaWrapper} ${styles.image}`}
    />
    {content && (
      <div className={`${styles.textContent} ${styles.contentPadding}`}>
        {content}
      </div>
    )}
  </div>
);

const VideoPost = ({ content, link }: { content: string; link: string }) => (
  <div className={styles.postContainer}>
    <video
      src={link}
      controls
      className={`${styles.mediaWrapper} ${styles.video}`}
    />
    {content && (
      <div className={`${styles.textContent} ${styles.contentPadding}`}>
        {content}
      </div>
    )}
  </div>
);
