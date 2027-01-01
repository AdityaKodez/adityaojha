"use client";

import Image from "next/image";
import { useState } from "react";

import { PortfolioSticker } from "@/components/shared/portfolio-sticker";
import { describePresence } from "@/lib/discord-status";
import { cn } from "@/lib/utils";

import { useDiscordPresence } from "./use-discord-presence";
import links from "./letter-links.module.css";

/**
 * The letter's live sentence, continuing "I'm most active on X." with what
 * Aditya is doing on Discord. Renders nothing on the server, while offline,
 * and whenever the presence can't be read.
 */
export function PresenceLine() {
  const data = useDiscordPresence();
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const presence = data ? describePresence(data) : null;
  if (!presence) return null;

  const image = presence.image !== failedImage ? presence.image : null;
  const sentence = `${presence.lead} ${presence.name}${presence.tail}.`;

  return (
    <span key={sentence} className={links.presence}>
      {" "}
      {presence.lead}{" "}
      {presence.href ? (
        <a
          href={presence.href}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(links.link, links.live)}
        >
          {presence.name}
          <span aria-hidden="true" className={links.line} />
          <span aria-hidden="true" className={links.preview}>
            {image ? (
              <Image
                src={image}
                alt=""
                width={64}
                height={64}
                className={links.art}
                draggable={false}
                unoptimized
                onError={() => setFailedImage(image)}
              />
            ) : null}
            <PortfolioSticker name={`activity-${presence.kind}`} size={48} />
          </span>
        </a>
      ) : (
        <strong className={links.liveName}>{presence.name}</strong>
      )}
      {presence.tail}.
    </span>
  );
}
