import type { Metadata } from "next";
import { notFoundConfig } from "@/config/not-found";
import { NotFoundLoader } from "./not-found-loader";
import styles from "./not-found.module.css";

export const metadata: Metadata = {
  title: notFoundConfig.title,
  alternates: {
    canonical: null,
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function NotFound() {
  return (
    <main id="main-content" data-not-found="" className={styles.page}>
      <NotFoundLoader />
    </main>
  );
}
