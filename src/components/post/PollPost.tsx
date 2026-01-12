import { PollOption } from "@/types";
import { useActions } from "@/hooks/useActions";
import { useSinglePostCtx } from "@/contexts/SinglePostContext";
import styles from "./PollPost.module.scss";
import { useUserCtx } from "@/contexts/UserContext";

export function PollPost() {
  const { optPollVote } = useActions();
  const { post } = useSinglePostCtx();
  const { userId } = useUserCtx();

  // sprawdzenie czy użytkownik oddał już głos
  let votedId: string | undefined;
  if (userId && post.pollOptions) {
    for (const opt of post.pollOptions) {
      if (opt.votes.includes(userId)) votedId = opt.id;
    }
  }

  const totalVotes = post.pollOptions
    ? post.pollOptions.reduce(
        (sum: number, opt: PollOption) => sum + opt.votes.length,
        0
      )
    : 0;

  return (
    <div className={styles.pollWrapper}>
      {post.link && (
        <img
          src={post.link}
          alt="Poll content"
          className={styles.pollImage}
          loading="lazy"
          draggable={false}
        />
      )}

      <span className={styles.pollQuestion}>{post.content}</span>

      {post.pollOptions && (
        <ul className={styles.optionsList}>
          {post.pollOptions.map((opt: PollOption) => {
            const isSelected = votedId === opt.id;
            const percentage =
              totalVotes > 0
                ? Math.round((opt.votes.length / totalVotes) * 100)
                : 0;

            return (
              <li
                key={opt.id}
                onClick={() =>
                  // !votedId &&
                  optPollVote(post.id, opt.id)
                }
                className={`
                  ${styles.optionItem} 
                  ${isSelected ? styles.selected : ""} 
                  ${votedId ? styles.voted : ""}
                `}
                tabIndex={0}
                aria-pressed={isSelected}
              >
                {totalVotes > 0 && (
                  <div
                    className={styles.progressBar}
                    style={{
                      width: `${percentage}%`,
                      minWidth: percentage > 0 ? "8px" : "0",
                    }}
                  />
                )}

                <div className={styles.optionContent}>
                  <span className={styles.label}>{opt.label}</span>
                  <span className={styles.percentage}>
                    {totalVotes > 0 ? `${percentage}%` : "\u00A0"}
                  </span>
                  <span className={styles.voteCount}>{opt.votes.length}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
