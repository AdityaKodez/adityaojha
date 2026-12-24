"use client";

import { SPONSOR_CHECKOUT_PATH } from "@/lib/sponsor-checkout";
import { cn } from "@/lib/utils";
import type { ComponentProps, MouseEvent, ReactNode } from "react";

export { SPONSOR_CHECKOUT_PATH };

type SponsorCheckoutButtonProps = {
  children: ReactNode;
  className?: string;
} & Omit<ComponentProps<"button">, "type" | "children" | "className">;

export function startSponsorCheckout() {
  window.location.assign(SPONSOR_CHECKOUT_PATH);
}

/**
 * Checkout trigger that never emits a crawlable API anchor or a GET form.
 * Full-page navigation is required so the route can 302 to Dodo. A form
 * would also be blocked by CSP `form-action 'self'` on that cross-origin
 * redirect in Chromium and WebKit.
 */
export function SponsorCheckoutButton({
  children,
  className,
  onClick,
  ...buttonProps
}: SponsorCheckoutButtonProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    onClick?.(event);
    if (event.defaultPrevented) return;
    startSponsorCheckout();
  }

  return (
    <button
      type="button"
      className={cn("cursor-pointer border-0 bg-transparent p-0", className)}
      {...buttonProps}
      onClick={handleClick}
    >
      {children}
    </button>
  );
}
