"use client";

import { useState } from "react";
import { Post } from "@/types/types";
import { Modal } from "./Modal";
import styles from "./MediaPreview.module.scss";

export function MediaPreview({ post }: { post: Post }) {
  const [isOpen, setIsOpen] = useState(false);

  if (!post.link || typeof post.link !== "string") return null;

  const isVideo = post.type === "VIDEO";

  return (
    <>
      <div className={styles.thumbnail} onClick={() => setIsOpen(true)}>
        {isVideo ? (
          <video
            src={post.link}
            className="h-full w-full object-cover"
            muted
            playsInline
            onLoadedData={(e) => {
              e.currentTarget.currentTime = 0.1; // Generate preview frame
            }}
          />
        ) : (
          <img
            src={post.link}
            alt="Podgląd"
            className="h-full w-full object-cover"
          />
        )}

        <div className={styles.overlay}>
          {isVideo ? (
            <div className={styles.playIcon} />
          ) : (
            <svg
              className="h-4 w-4 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={3}
            >
              <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          )}
        </div>
      </div>

      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)}>
        <div className={styles.cinemaWrapper}>
          {isVideo ? (
            <video
              src={post.link}
              controls
              autoPlay
              className="object-contain"
            />
          ) : (
            <img
              src={post.link}
              alt="Widok pełnoekranowy"
              className="object-contain"
            />
          )}
        </div>
      </Modal>
    </>
  );
}
