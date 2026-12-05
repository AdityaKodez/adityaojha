"use client";

import {
  WorkflowStatusBadge,
  workflowStatuses,
  type WorkflowStatusBadgeProps,
} from "@/components/ui/workflow-status";

/**
 * Displays the workflow status badges controlled directly by the component props.
 */
export function WorkflowStatusDemo({
  variant = "solid",
  size = "default",
  iconOnly = false,
}: Partial<WorkflowStatusBadgeProps> = {}) {
  return (
    <div className="flex w-full items-center justify-center py-8 sm:py-12">
      <div
        aria-label={
          iconOnly
            ? `Workflow statuses, ${variant}, icon only`
            : `Workflow statuses, ${variant}`
        }
        className="flex max-w-lg flex-wrap items-center justify-center gap-2.5"
        role="list"
      >
        {workflowStatuses.map((status) => (
          <div key={status} role="listitem">
            <WorkflowStatusBadge
              iconOnly={iconOnly}
              size={size}
              status={status}
              variant={variant}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default WorkflowStatusDemo;
