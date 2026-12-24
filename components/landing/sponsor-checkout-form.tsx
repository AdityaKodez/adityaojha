"use client";

import { SPONSOR_CHECKOUT_PATH } from "@/lib/sponsor-checkout";
import { cn } from "@/lib/utils";
import type { ComponentProps, ReactNode } from "react";

export { SPONSOR_CHECKOUT_PATH };

type SponsorCheckoutFormProps = {
  children: ReactNode;
  className?: string;
  formClassName?: string;
} & Omit<ComponentProps<"button">, "type" | "children" | "className">;

/**
 * Checkout trigger that never emits a crawlable API anchor.
 * A GET form keeps the 302 flow working without JavaScript, and Google
 * does not treat form actions as followable links.
 */
export function SponsorCheckoutForm({
  children,
  className,
  formClassName,
  ...buttonProps
}: SponsorCheckoutFormProps) {
  return (
    <form
      action={SPONSOR_CHECKOUT_PATH}
      method="get"
      className={formClassName ?? "contents"}
    >
      <button
        type="submit"
        className={cn("cursor-pointer border-0 bg-transparent p-0", className)}
        {...buttonProps}
      >
        {children}
      </button>
    </form>
  );
}
