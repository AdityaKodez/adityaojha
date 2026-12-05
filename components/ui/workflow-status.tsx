import { clsx, type ClassValue } from "clsx";
import type { ComponentProps, ComponentType, SVGProps } from "react";
import { twMerge } from "tailwind-merge";

export const workflowStatuses = [
  "success",
  "refreshed",
  "submitted",
  "failed",
  "alert",
  "unknown",
] as const;

export type LegacyWorkflowStatus =
  | "pending"
  | "in-progress"
  | "in-review"
  | "expired";

export type WorkflowStatus =
  | (typeof workflowStatuses)[number]
  | LegacyWorkflowStatus;

export type WorkflowStatusValue = WorkflowStatus | (string & {});
export type WorkflowStatusBadgeSize = "sm" | "default";
export type WorkflowStatusBadgeVariant = "outline" | "solid";
export type WorkflowStatusIcon = ComponentType<SVGProps<SVGSVGElement>>;

export interface WorkflowStatusBadgeProps extends ComponentProps<"span"> {
  status: WorkflowStatusValue;
  /** Visual treatment: outlined pill or glossy solid pill. */
  variant?: WorkflowStatusBadgeVariant;
  /** Overrides the default or inferred label for the selected state. */
  label?: string;
  /** Replaces the state's default icon. */
  icon?: WorkflowStatusIcon;
  /** Replaces the state's background, ring, and foreground colour classes. */
  colorClassName?: string;
  /** Adds classes to the icon. */
  iconClassName?: string;
  /** Reduces the badge footprint for dense interfaces. */
  size?: WorkflowStatusBadgeSize;
  /**
   * Shows the icon-only form. The state label stays in the accessibility tree
   * as visually hidden text, so no aria-label is required.
   */
  iconOnly?: boolean;
}

type VariantStyles = {
  badgeClassName: string;
  iconClassName: string;
};

type StatusPresentation = {
  label: string;
  icon: WorkflowStatusIcon;
  outline: VariantStyles;
  solid: VariantStyles;
  /** Outline surface classes kept for compatibility with existing consumers. */
  className: string;
  iconClassName?: string;
};

const CIRCLE_OUTER = "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z";

function createStatusIcon(d: string): WorkflowStatusIcon {
  return function StatusGlyph({ className, ...props }: SVGProps<SVGSVGElement>) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className={className}
        {...props}
      >
        <path fillRule="evenodd" clipRule="evenodd" d={d} />
      </svg>
    );
  };
}

const SuccessSealIcon = createStatusIcon(
  "M12.00 1.67 C13.35 1.67 14.30 3.46 15.36 3.90 C16.42 4.34 18.35 3.74 19.30 4.70 C20.26 5.65 19.66 7.58 20.10 8.64 C20.54 9.70 22.33 10.65 22.33 12.00 C22.33 13.35 20.54 14.30 20.10 15.36 C19.66 16.42 20.26 18.35 19.30 19.30 C18.35 20.26 16.42 19.66 15.36 20.10 C14.30 20.54 13.35 22.33 12.00 22.33 C10.65 22.33 9.70 20.54 8.64 20.10 C7.58 19.66 5.65 20.26 4.70 19.30 C3.74 18.35 4.34 16.42 3.90 15.36 C3.46 14.30 1.67 13.35 1.67 12.00 C1.67 10.65 3.46 9.70 3.90 8.64 C4.34 7.58 3.74 5.65 4.70 4.70 C5.65 3.74 7.58 4.34 8.64 3.90 C9.70 3.46 10.65 1.67 12.00 1.67 Z M8.94 11.51 L10.74 13.30 L15.19 8.67 A1.05 1.05 0 1 1 16.71 10.13 L11.51 15.53 A1.05 1.05 0 0 1 10.01 15.54 L7.46 12.99 A1.05 1.05 0 1 1 8.94 11.51 Z",
);

const RefreshedCircleIcon = createStatusIcon(
  `${CIRCLE_OUTER} M17.57 13.49 A5.77 5.77 0 1 1 13.00 6.32 L12.93 4.73 L15.63 7.82 L12.02 9.89 L12.61 8.52 A3.53 3.53 0 1 0 15.41 12.91 A1.12 1.12 0 1 1 17.57 13.49 Z`,
);

const FailureCircleIcon = createStatusIcon(
  `${CIRCLE_OUTER} M12.00 13.48 L13.84 15.32 A1.05 1.05 0 0 0 15.32 13.84 L13.48 12.00 L15.32 10.16 A1.05 1.05 0 0 0 13.84 8.68 L12.00 10.52 L10.16 8.68 A1.05 1.05 0 0 0 8.68 10.16 L10.52 12.00 L8.68 13.84 A1.05 1.05 0 0 0 10.16 15.32 Z`,
);

const AlertTriangleIcon = createStatusIcon(
  "M9.96 4.50 A2.35 2.35 0 0 1 14.04 4.50 L21.31 17.29 A2.35 2.35 0 0 1 19.26 20.80 L4.74 20.80 A2.35 2.35 0 0 1 2.69 17.29 Z M12.00 8.55 A1.05 1.05 0 0 1 13.05 9.60 L13.05 13.40 A1.05 1.05 0 1 1 10.95 13.40 L10.95 9.60 A1.05 1.05 0 0 1 12.00 8.55 Z M12.00 15.75 A1.20 1.20 0 1 1 12.00 18.15 A1.20 1.20 0 1 1 12.00 15.75 Z",
);

const UnknownCircleIcon = createStatusIcon(
  `${CIRCLE_OUTER} M8.93 9.50 C8.93 7.62 10.30 6.45 12.10 6.45 C13.95 6.45 15.22 7.62 15.22 9.35 C15.22 10.72 14.32 11.42 13.55 11.98 C13.08 12.32 12.92 12.62 12.92 13.20 L12.92 13.55 A0.92 0.92 0 1 1 11.08 13.55 L11.08 13.10 C11.08 11.95 11.65 11.25 12.40 10.72 C12.98 10.30 13.34 9.95 13.34 9.38 C13.34 8.65 12.80 8.20 12.06 8.20 C11.30 8.20 10.77 8.70 10.77 9.50 A0.92 0.92 0 1 1 8.93 9.50 Z M12.00 15.80 A1.15 1.15 0 1 1 12.00 18.10 A1.15 1.15 0 1 1 12.00 15.80 Z`,
);

const SubmittedCircleIcon = createStatusIcon(
  `${CIRCLE_OUTER} M7.75 11.20 L15.55 7.95 C16.18 7.69 16.81 8.32 16.55 8.95 L13.30 16.75 C13.02 17.42 12.06 17.36 11.86 16.66 L11.12 13.88 L8.34 13.14 C7.64 12.94 7.58 11.98 7.75 11.20 Z`,
);

const InReviewCircleIcon = createStatusIcon(
  `${CIRCLE_OUTER} M6.45 12.00 C7.65 9.35 9.72 8.05 12.00 8.05 C14.28 8.05 16.35 9.35 17.55 12.00 C16.35 14.65 14.28 15.95 12.00 15.95 C9.72 15.95 7.65 14.65 6.45 12.00 Z M12.00 10.15 A1.85 1.85 0 1 0 12.00 13.85 A1.85 1.85 0 1 0 12.00 10.15 Z`,
);

const ExpiredCircleIcon = createStatusIcon(
  `${CIRCLE_OUTER} M11.08 7.20 A0.92 0.92 0 0 1 12.92 7.20 L12.92 11.47 L15.66 13.05 A0.92 0.92 0 0 1 14.74 14.65 L11.54 12.80 A0.92 0.92 0 0 1 11.08 12.00 Z`,
);

const SUCCESS_STYLES: Pick<StatusPresentation, "outline" | "solid"> = {
  outline: {
    badgeClassName:
      "bg-transparent text-[#1ea83d] ring-[#79ca8a] dark:text-[#5ee47b] dark:ring-[#4ade80]/55",
    iconClassName: "text-[#76c986] dark:text-[#4ade80]/80",
  },
  solid: {
    badgeClassName:
      "bg-gradient-to-b from-[#55d463] to-[#2eb348] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_-2px_rgba(46,179,72,0.36)] dark:from-[#43c855] dark:to-[#229e3b] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_14px_-2px_rgba(34,158,59,0.45)]",
    iconClassName: "text-[#08931f] dark:text-[#087a1b]",
  },
};

const REFRESHED_STYLES: Pick<StatusPresentation, "outline" | "solid"> = {
  outline: {
    badgeClassName:
      "bg-transparent text-[#1f59dc] ring-[#7699e6] dark:text-[#7da5ff] dark:ring-[#6088f2]/60",
    iconClassName: "text-[#7598e5] dark:text-[#6088f2]/85",
  },
  solid: {
    badgeClassName:
      "bg-gradient-to-b from-[#5483ee] to-[#245ddb] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_4px_12px_-2px_rgba(36,93,219,0.36)] dark:from-[#4877e6] dark:to-[#1f52c7] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_14px_-2px_rgba(31,82,199,0.45)]",
    iconClassName: "text-[#0535c9] dark:text-[#042cad]",
  },
};

const FAILED_STYLES: Pick<StatusPresentation, "outline" | "solid"> = {
  outline: {
    badgeClassName:
      "bg-transparent text-[#e63333] ring-[#ee8282] dark:text-[#ff7a7a] dark:ring-[#f46b6b]/60",
    iconClassName: "text-[#ee8282] dark:text-[#f46b6b]/85",
  },
  solid: {
    badgeClassName:
      "bg-gradient-to-b from-[#f56263] to-[#ea3835] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_4px_12px_-2px_rgba(234,56,53,0.36)] dark:from-[#eb5456] dark:to-[#d92d2a] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_14px_-2px_rgba(217,45,42,0.45)]",
    iconClassName: "text-[#c81010] dark:text-[#a80c0c]",
  },
};

const ALERT_STYLES: Pick<StatusPresentation, "outline" | "solid"> = {
  outline: {
    badgeClassName:
      "bg-transparent text-[#f7941d] ring-[#fac285] dark:text-[#ffb057] dark:ring-[#fba954]/60",
    iconClassName: "text-[#f9be7f] dark:text-[#fba954]/85",
  },
  solid: {
    badgeClassName:
      "bg-gradient-to-b from-[#ffa13e] to-[#f4821f] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_-2px_rgba(244,130,31,0.36)] dark:from-[#f59432] dark:to-[#e07314] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_14px_-2px_rgba(224,115,20,0.45)]",
    iconClassName: "text-[#d95800] dark:text-[#bf4c00]",
  },
};

const UNKNOWN_STYLES: Pick<StatusPresentation, "outline" | "solid"> = {
  outline: {
    badgeClassName:
      "bg-transparent text-[#949494] ring-[#dcdcdc] dark:text-zinc-400 dark:ring-zinc-700",
    iconClassName: "text-[#cccccc] dark:text-zinc-600",
  },
  solid: {
    badgeClassName:
      "bg-gradient-to-b from-[#ffffff] to-[#ededed] text-[#8f8f8f] ring-1 ring-inset ring-black/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_4px_12px_-2px_rgba(0,0,0,0.08),0_1px_2px_rgba(0,0,0,0.05)] dark:from-zinc-800 dark:to-zinc-900 dark:text-zinc-300 dark:ring-white/[0.08] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_4px_12px_-2px_rgba(0,0,0,0.45)]",
    iconClassName: "text-[#9c9c9c] dark:text-zinc-500",
  },
};

const SUBMITTED_STYLES: Pick<StatusPresentation, "outline" | "solid"> = {
  outline: {
    badgeClassName:
      "bg-transparent text-[#6d44d8] ring-[#a88cf0] dark:text-[#b49dff] dark:ring-[#8e6ff2]/60",
    iconClassName: "text-[#9f82eb] dark:text-[#8e6ff2]/85",
  },
  solid: {
    badgeClassName:
      "bg-gradient-to-b from-[#946ff2] to-[#6d42dc] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.26),0_4px_12px_-2px_rgba(109,66,220,0.36)] dark:from-[#8660e8] dark:to-[#5e34cc] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_14px_-2px_rgba(94,52,204,0.45)]",
    iconClassName: "text-[#4620a8] dark:text-[#39178f]",
  },
};

const IN_REVIEW_STYLES: Pick<StatusPresentation, "outline" | "solid"> = {
  outline: {
    badgeClassName:
      "bg-transparent text-[#c2850a] ring-[#e9c46a] dark:text-[#f5cb5c] dark:ring-[#e9c46a]/60",
    iconClassName: "text-[#e5be5c] dark:text-[#e9c46a]/85",
  },
  solid: {
    badgeClassName:
      "bg-gradient-to-b from-[#f3c144] to-[#dc9a14] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_4px_12px_-2px_rgba(220,154,20,0.36)] dark:from-[#e4b338] dark:to-[#c98a0c] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_4px_14px_-2px_rgba(201,138,12,0.45)]",
    iconClassName: "text-[#9a6500] dark:text-[#825400]",
  },
};

function definePresentation(
  label: string,
  icon: WorkflowStatusIcon,
  styles: Pick<StatusPresentation, "outline" | "solid">,
): StatusPresentation {
  return {
    label,
    icon,
    outline: styles.outline,
    solid: styles.solid,
    className: styles.outline.badgeClassName,
  };
}

export const workflowStatusPresentations: Record<
  WorkflowStatus,
  StatusPresentation
> = {
  success: definePresentation("Successful", SuccessSealIcon, SUCCESS_STYLES),
  refreshed: definePresentation("Refreshed", RefreshedCircleIcon, REFRESHED_STYLES),
  failed: definePresentation("Failure", FailureCircleIcon, FAILED_STYLES),
  alert: definePresentation("Alert", AlertTriangleIcon, ALERT_STYLES),
  unknown: definePresentation("Unknown", UnknownCircleIcon, UNKNOWN_STYLES),
  pending: definePresentation("Pending", AlertTriangleIcon, ALERT_STYLES),
  "in-progress": definePresentation(
    "In progress",
    RefreshedCircleIcon,
    REFRESHED_STYLES,
  ),
  submitted: definePresentation(
    "Submitted",
    SubmittedCircleIcon,
    SUBMITTED_STYLES,
  ),
  "in-review": definePresentation(
    "In review",
    InReviewCircleIcon,
    IN_REVIEW_STYLES,
  ),
  expired: definePresentation("Expired", ExpiredCircleIcon, UNKNOWN_STYLES),
};

/** Default label for a state. Useful for filters and legends built alongside the badge. */
export function getWorkflowStatusLabel(status: WorkflowStatusValue): string {
  return isWorkflowStatus(status)
    ? workflowStatusPresentations[status].label
    : humanizeStatus(status);
}

function isWorkflowStatus(status: WorkflowStatusValue): status is WorkflowStatus {
  return status in workflowStatusPresentations;
}

function humanizeStatus(status: string) {
  const label = status.trim().replace(/[-_]+/g, " ");
  return label ? label.charAt(0).toUpperCase() + label.slice(1) : "Status";
}

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * A semantic status pill with outlined and glossy solid treatments. Each built-in
 * state pairs a filled cutout glyph, colour palette, and accessible text without
 * requiring an external icon library or stylesheet.
 */
export function WorkflowStatusBadge({
  status,
  variant = "outline",
  label,
  icon,
  colorClassName,
  iconClassName,
  size = "default",
  iconOnly = false,
  className,
  ...props
}: WorkflowStatusBadgeProps) {
  const presentation = isWorkflowStatus(status)
    ? workflowStatusPresentations[status]
    : undefined;
  const fallbackStyles = UNKNOWN_STYLES[variant];
  const variantStyles = presentation?.[variant] ?? fallbackStyles;
  const Icon = icon ?? presentation?.icon ?? UnknownCircleIcon;
  const resolvedLabel = label ?? presentation?.label ?? humanizeStatus(status);

  return (
    <span
      data-status={status}
      data-variant={variant}
      className={cn(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-medium leading-none tracking-[-0.01em]",
        variant === "outline" &&
          (size === "sm" ? "ring-1 ring-inset" : "ring-[1.5px] ring-inset"),
        iconOnly
          ? size === "sm"
            ? "size-6"
            : "size-9"
          : size === "sm"
            ? "min-h-6 gap-1.5 pl-1.5 pr-2.5 py-0.5 text-xs"
            : "min-h-9 gap-2 pl-2.5 pr-3.5 py-1.5 text-sm",
        colorClassName ?? variantStyles.badgeClassName,
        className,
      )}
      {...props}
    >
      <Icon
        aria-hidden="true"
        strokeWidth={icon ? 2.25 : undefined}
        className={cn(
          "shrink-0 motion-reduce:animate-none",
          size === "sm" ? "size-3.5" : "size-[18px]",
          !colorClassName && variantStyles.iconClassName,
          presentation?.iconClassName,
          iconClassName,
        )}
      />
      {iconOnly ? <span className="sr-only">{resolvedLabel}</span> : resolvedLabel}
    </span>
  );
}
