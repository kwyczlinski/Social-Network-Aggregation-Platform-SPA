import { useSinglePostCtx } from "@/contexts/SinglePostContext";
import { PollPost } from "@/components/post/PollPost";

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
      return;
  }
}

const TextPost = ({ content }: { content: string }) => {
  return (
    <div>
      <div>{content}</div>
    </div>
  );
};

const ImagePost = ({ content, link }: { content: string; link: string }) => {
  return (
    <div>
      <img src={link} alt="Obrazek w poscie" />
      <div>{content}</div>
    </div>
  );
};

const VideoPost = ({ content, link }: { content: string; link: string }) => {
  return (
    <div>
      <video src={link} controls />
      <div>{content}</div>
    </div>
  );
};
