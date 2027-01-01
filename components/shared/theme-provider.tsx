"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import { useEffect } from "react";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Next renders both "icon" and "shortcut icon". Keep them in sync without
  // touching the Apple home-screen icon or changing the server metadata.
  useEffect(() => {
    const originals = new Map<HTMLLinkElement, string>();
    const restore = () => {
      originals.forEach((href, icon) => icon.setAttribute("href", href));
      originals.clear();
    };
    const sync = () => {
      if (!document.hidden) return restore();
      const icons = document.querySelectorAll<HTMLLinkElement>('link[rel~="icon"]');
      for (const icon of icons) {
        const href = icon.getAttribute("href");
        if (!href || originals.has(icon)) continue;
        originals.set(icon, href);
        icon.href = "/favicon-sleeping.svg";
      }
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      restore();
    };
  }, []);

  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
