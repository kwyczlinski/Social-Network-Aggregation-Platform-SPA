import Link from "next/link";
import styles from "./Logo.module.scss";

export function Logo() {
  return (
    <Link href="/" className={styles.logoLink} aria-label="Strona główna">
      <span className={styles.icon}>🌐</span>
      <span>Social Agregator</span>
    </Link>
  );
}
