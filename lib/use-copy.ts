import { useCallback, useEffect, useState } from "react";
import { playCopySound } from "@/lib/site-sounds";

export type CopyStatus = "idle" | "copied" | "error";

export function useCopy() {
  const [status, setStatus] = useState<CopyStatus>("idle");

  const copy = useCallback(async (value: string) => {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      setStatus("error");
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      playCopySound();
      setStatus("copied");
    } catch {
      // Clipboard is unavailable over plain HTTP or when permission is denied.
      setStatus("error");
    }
  }, []);

  /**
   * Preserves Safari/iOS user activation for lazily fetched text by starting a
   * promise-backed ClipboardItem write synchronously inside the click handler.
   */
  const copyAsync = useCallback(async (getText: () => Promise<string>) => {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      setStatus("error");
      return;
    }
    try {
      if (
        typeof ClipboardItem !== "undefined" &&
        typeof navigator.clipboard.write === "function"
      ) {
        const blobPromise = getText().then(
          (text) => new Blob([text], { type: "text/plain" }),
        );
        await navigator.clipboard.write([
          new ClipboardItem({ "text/plain": blobPromise }),
        ]);
      } else {
        const text = await getText();
        await navigator.clipboard.writeText(text);
      }
      playCopySound();
      setStatus("copied");
    } catch {
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    if (status === "idle") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);

  return { status, copy, copyAsync };
}
