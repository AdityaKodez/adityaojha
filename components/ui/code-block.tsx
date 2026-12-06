"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { highlightCode, type CodeLanguage } from "./code-block-highlight";
import styles from "./code-block.module.css";

export type { CodeLanguage } from "./code-block-highlight";

export interface CodeBlockProps {
  code: string;
  language: CodeLanguage;
  label?: string;
  filename?: string;
  compact?: boolean;
}

const LANGUAGE_LABELS: Record<CodeLanguage, string> = {
  tsx: "TSX",
  jsx: "JSX",
  ts: "TypeScript",
  js: "JavaScript",
  bash: "Bash",
  json: "JSON",
  html: "HTML",
  css: "CSS",
};

function LanguageLogo({ language }: { language: CodeLanguage }) {
  switch (language) {
    case "tsx":
    case "jsx":
      return (
        <svg
          className={`${styles.languageIcon} ${styles.reactIcon}`}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="2.1" fill="currentColor" />
          <ellipse cx="12" cy="12" rx="9.5" ry="3.8" stroke="currentColor" strokeWidth="1.5" />
          <ellipse
            cx="12"
            cy="12"
            rx="9.5"
            ry="3.8"
            stroke="currentColor"
            strokeWidth="1.5"
            transform="rotate(60 12 12)"
          />
          <ellipse
            cx="12"
            cy="12"
            rx="9.5"
            ry="3.8"
            stroke="currentColor"
            strokeWidth="1.5"
            transform="rotate(120 12 12)"
          />
        </svg>
      );

    case "ts":
      return (
        <svg
          className={`${styles.languageIcon} ${styles.typescriptIcon}`}
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <rect x="2" y="2" width="16" height="16" rx="3.5" fill="currentColor" />
          <path
            d="M5.75 9.25h4.5M8 9.25v5.5M14.75 10.6c-.3-.55-.85-.85-1.5-.85-.85 0-1.45.45-1.45 1.15 0 .65.45.95 1.35 1.25l.45.15c.75.25 1.2.55 1.2 1.25 0 .85-.7 1.35-1.7 1.35-.85 0-1.5-.35-1.85-1"
            stroke="white"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "js":
      return (
        <svg
          className={`${styles.languageIcon} ${styles.javascriptIcon}`}
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <rect x="2" y="2" width="16" height="16" rx="3.5" fill="currentColor" />
          <path
            d="M9.2 9.25v3.95c0 .95-.5 1.55-1.4 1.55-.65 0-1.1-.3-1.35-.75M14.8 10.5c-.25-.5-.8-.8-1.45-.8-.8 0-1.35.42-1.35 1.08 0 .6.4.9 1.25 1.18l.42.14c.75.25 1.18.55 1.18 1.22 0 .82-.68 1.33-1.65 1.33-.8 0-1.42-.32-1.78-.92"
            stroke="rgb(30 27 24)"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "bash":
      return (
        <svg
          className={`${styles.languageIcon} ${styles.terminalIcon}`}
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="2.25"
            y="3.25"
            width="15.5"
            height="13.5"
            rx="3"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="m6.25 8 2.5 2-2.5 2M10.5 12.25h3.25"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "json":
      return (
        <svg
          className={`${styles.languageIcon} ${styles.jsonIcon}`}
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M7.5 4.25c-1.25 0-1.75.65-1.75 1.75v2c0 1-.55 1.75-1.5 2 .95.25 1.5 1 1.5 2v2c0 1.1.5 1.75 1.75 1.75M12.5 4.25c1.25 0 1.75.65 1.75 1.75v2c0 1 .55 1.75 1.5 2-.95.25-1.5 1-1.5 2v2c0 1.1-.5 1.75-1.75 1.75"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "html":
      return (
        <svg
          className={`${styles.languageIcon} ${styles.htmlIcon}`}
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="m6.75 6.25-3.5 3.75 3.5 3.75M13.25 6.25l3.5 3.75-3.5 3.75M11.25 4.5l-2.5 11"
            stroke="currentColor"
            strokeWidth="1.55"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case "css":
    default:
      return (
        <svg
          className={`${styles.languageIcon} ${styles.terminalIcon}`}
          viewBox="0 0 20 20"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="m7 6.5-3.5 3.5L7 13.5M13 6.5l3.5 3.5-3.5 3.5M11 4.5l-2 11"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export function CodeBlock({
  code,
  language,
  label,
  filename,
  compact = false,
}: CodeBlockProps) {
  const cleanCode = useMemo(() => code.replace(/^(?:\r?\n)+|(?:\r?\n)+$/g, ""), [code]);
  const tokens = useMemo(() => highlightCode(cleanCode, language), [cleanCode, language]);
  const [copyResult, setCopyResult] = useState<{
    code: string;
    status: "copied" | "error";
  } | null>(null);
  const copyPending = useRef(false);
  const copyStatus = copyResult?.code === cleanCode ? copyResult.status : null;

  useEffect(() => {
    if (!copyResult) return;
    const timer = window.setTimeout(() => setCopyResult(null), 1600);
    return () => window.clearTimeout(timer);
  }, [copyResult]);

  async function handleCopy() {
    if (copyPending.current) return;
    copyPending.current = true;
    try {
      await navigator.clipboard.writeText(cleanCode);
      setCopyResult({ code: cleanCode, status: "copied" });
    } catch {
      setCopyResult({ code: cleanCode, status: "error" });
    } finally {
      copyPending.current = false;
    }
  }

  const displayLabel = label ?? LANGUAGE_LABELS[language];
  const copyMessage = copyStatus === "copied" ? "Copied to clipboard" : copyStatus === "error" ? "Could not copy code" : "";

  const copyButton = (
    <button
      type="button"
      className={styles.copy}
      onClick={handleCopy}
      disabled={cleanCode.trim() === ""}
      aria-label={`Copy ${displayLabel} code`}
      title={copyMessage || "Copy code"}
    >
      <span className={styles.copyIcon} aria-hidden="true">
        <svg className={styles.copySheets} viewBox="0 0 18 18" fill="none">
          <rect x="6" y="6" width="9" height="9" rx="1.75" />
          <path d="M11.5 3.75A1.75 1.75 0 0 0 9.75 2H4a2 2 0 0 0-2 2v5.75a1.75 1.75 0 0 0 1.75 1.75" />
        </svg>
        <svg className={styles.copyCheck} viewBox="0 0 18 18" fill="none">
          <path d="m4 9.25 3.25 3.25L14 5.75" />
        </svg>
        <svg className={styles.copyError} viewBox="0 0 18 18" fill="none">
          <path d="M9 4.5v5.25m0 3.5h.01" />
        </svg>
      </span>
    </button>
  );

  return (
    <div
      className={styles.tray}
      data-compact={compact ? "true" : undefined}
      data-copy-status={copyStatus ?? undefined}
    >
      {!compact && (
        <div className={styles.header}>
          <div className={styles.language}>
            <LanguageLogo language={language} />
            <span className={styles.languageName}>{displayLabel}</span>
            {filename && (
              <>
                <span className={styles.separator} aria-hidden="true">
                  ·
                </span>
                <span className={styles.filename}>{filename}</span>
              </>
            )}
          </div>

          {copyButton}
        </div>
      )}

      <div className={styles.card}>
        <pre
          className={styles.pre}
          tabIndex={0}
          role="group"
          aria-label={`${displayLabel} code`}
        >
          <code className={styles.code}>
            {tokens.map((token, idx) =>
              token.type === "plain" ? (
                <span key={idx}>{token.value}</span>
              ) : (
                <span key={idx} className={styles[token.type]}>
                  {token.value}
                </span>
              )
            )}
          </code>
        </pre>
        {compact && copyButton}
      </div>
      <span className={styles.status} role="status">{copyMessage}</span>
    </div>
  );
}
