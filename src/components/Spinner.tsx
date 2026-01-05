"use client";

import styles from "./Spinner.module.scss";

export function Spinner() {
  return (
    <div className={styles.spinnerContainer} role="status">
      <span className={styles.loader}></span>
      <span className="sr-only">Loading...</span>
    </div>
  );
}
