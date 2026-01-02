import { PollOption, Post } from "@/types/types";
import { useActions } from "@/hooks/useActions";
import { useSinglePostCtx } from "@/contexts/SinglePostContext";

export function PollPost() {
  const { optPollVote } = useActions();
  const { post } = useSinglePostCtx();

  return (
    <div>
      {post.link && <img src={post.link} alt="Obrazek w poscie" />}
      <span>{post.content}</span>
      {post.pollOptions && (
        <ul>
          {post.pollOptions.map((opt: PollOption) => (
            <li key={opt.id} onClick={() => optPollVote(post.id, opt.id)}>
              <span>{opt.label}</span>
              <span>{opt.votes.length}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
