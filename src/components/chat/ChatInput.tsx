import { useState, useEffect, Ref } from "react";
import styles from "./ChatInput.module.scss";

export function ChatInput({
  onSend,
  inputRef,
}: {
  onSend: (text: string) => boolean;
  inputRef: Ref<HTMLInputElement> | null;
}) {
  const [text, setText] = useState("");

  useEffect(() => {
    inputRef?.current.focus();
  }, []);

  const handleSend = () => {
    if (!text.trim()) return;
    onSend(text) && setText("");
  };

  return (
    <div className={styles.inputArea}>
      <input
        ref={inputRef}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleSend()}
        placeholder="Type here..."
      />
      <button
        className={styles.sendBtn}
        onClick={handleSend}
        aria-label="Wyślij"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="22" y1="2" x2="11" y2="13"></line>
          <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
        </svg>
      </button>
    </div>
  );
}
