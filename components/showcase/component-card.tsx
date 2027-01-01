"use client";

import Link from "next/link";

import { LiveStage } from "@/components/showcase/live-stage";
import { CopyStatusIcon } from "@/components/showcase/copy-status-icon";
import { usePackageManager } from "@/components/showcase/copy-block";
import { getAddCommands } from "@/config/registry";
import { trackEvent } from "@/lib/analytics";
import { useCopy } from "@/lib/use-copy";
import { ArrowUpRight } from "@/components/shared/site-icons";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { ComponentDoc } from "@/config/types";
import styles from "@/components/showcase/showcase.module.css";

/**
 * One component on the /components grid: a soft Wash tray holding a Paper
 * stage with the real, playable demo, the name underneath, and a quiet copy
 * button for the install command. No borders, rings or shadows anywhere.
 */
export function ComponentCard({ component }: { component: ComponentDoc }) {
  const { id, title } = component;
  const manager = usePackageManager();
  const { status, copy } = useCopy();
  const command = getAddCommands(id)[manager] ?? getAddCommands(id).npm;

  const handleCopy = () => {
    void copy(command);
    trackEvent("registry_command_copied", {
      component_id: id,
      package_manager: manager,
      command,
      location: "component_card",
    });
  };

  return (
    <article className={`scroll-rise ${styles.tray}`}>
      <div className={styles.stage}>
        <LiveStage id={id} title={title} />
        <Link
          href={`/components/${id}`}
          className={styles.openHit}
          aria-label={`Open ${title}`}
          title={`Open ${title}`}
        >
          <span className={styles.openButton}>
            <ArrowUpRight size={16} />
          </span>
        </Link>
      </div>

      <div className={styles.cardFooter}>
        <Link href={`/components/${id}`} className={styles.titleLink}>
          {title}
        </Link>
        {component.new ? <span className={styles.newPill}>New</span> : null}
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              onClick={handleCopy}
              aria-label={
                status === "copied"
                  ? "Copied!"
                  : `Copy install command for ${title}`
              }
              className={styles.copyHit}
            >
              <CopyStatusIcon status={status} />
            </button>
          </TooltipTrigger>
          <TooltipContent>
            <p>
              {status === "copied"
                ? "Copied!"
                : status === "error"
                  ? "Copy failed"
                  : "Copy install command"}
            </p>
          </TooltipContent>
        </Tooltip>
      </div>
    </article>
  );
}
