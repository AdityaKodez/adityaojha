"use client";

import {
  ActivityType,
  getActivityImageUrl,
  getPrimaryActivity,
  statusDotColorMap,
  type DiscordStatus as DiscordStatusType,
  type LanyardData,
} from "@/lib/discord-status";
import { personalClientConfig } from "@/config/site-client";
import { socialsConfig } from "@/config/socials";
import { trackEvent } from "@/lib/analytics";
import { useQuery } from "@/lib/react-query";
import { useCopy } from "@/lib/use-copy";
import { cn } from "@/lib/utils";
import {
  CodingActivityIcon,
  CompetingActivityIcon,
  GenericActivityIcon,
  MusicActivityIcon,
  PlayingActivityIcon,
  StreamingActivityIcon,
  WatchingActivityIcon,
} from "@/components/landing/discord-activity-icons";
import { PresenceSkeleton } from "@/components/landing/discord-status";
import { CopyStatusIcon } from "@/components/showcase/copy-status-icon";
import type { CopyStatus } from "@/lib/use-copy";
import Image from "next/image";
import { useState, type CSSProperties } from "react";
import styles from "./discord-presence-card.module.css";

const fetchDiscordStatus = async (): Promise<LanyardData> => {
  const response = await fetch("/api/discord-status");

  if (!response.ok) {
    throw new Error("Failed to fetch Discord status.");
  }

  return response.json() as Promise<LanyardData>;
};

/* Discord has no public profile URL for a username, so the card copies the
   handle instead, from the same socials config entry the rest of the site uses. */
const discordSocial = socialsConfig.find((social) => social.id === "discord");

const activityTypeIcons: Record<number, typeof GenericActivityIcon> = {
  [ActivityType.PLAYING]: PlayingActivityIcon,
  [ActivityType.STREAMING]: StreamingActivityIcon,
  [ActivityType.LISTENING]: MusicActivityIcon,
  [ActivityType.WATCHING]: WatchingActivityIcon,
  [ActivityType.COMPETING]: CompetingActivityIcon,
  [ActivityType.CUSTOM]: GenericActivityIcon,
};

const codingApps = new Set(["Visual Studio Code", "Code", "Cursor", "Zed"]);

type Presence = {
  status: DiscordStatusType | null;
  title: string;
  subtitle: string;
  image: string | null;
  fallbackIcon: typeof GenericActivityIcon | null;
  listening: boolean;
};

function describePresence(data: LanyardData | undefined): Presence {
  const avatar = {
    image: personalClientConfig.avatar.src,
    fallbackIcon: null,
    listening: false,
  };

  if (!data) {
    return {
      status: null,
      title: "Can't reach Discord right now.",
      subtitle: "Messages still land, I'll reply when I see them.",
      ...avatar,
    };
  }

  const spotify = data.listening_to_spotify ? data.spotify : null;

  if (spotify) {
    return {
      status: data.discord_status,
      title: spotify.song,
      subtitle: spotify.artist,
      image: spotify.album_art_url,
      fallbackIcon: MusicActivityIcon,
      listening: true,
    };
  }

  const activity = getPrimaryActivity(data);

  if (activity) {
    const isCoding = codingApps.has(activity.name);

    return {
      status: data.discord_status,
      title: activity.name,
      subtitle: [activity.details, activity.state].filter(Boolean).join(" · "),
      image: getActivityImageUrl(activity),
      fallbackIcon: isCoding
        ? CodingActivityIcon
        : (activityTypeIcons[activity.type] ?? GenericActivityIcon),
      listening: activity.type === ActivityType.LISTENING,
    };
  }

  if (data.discord_status === "offline") {
    return {
      status: "offline",
      title: "Away from the keyboard.",
      subtitle: "Leave a message, I'll reply when I'm back.",
      ...avatar,
    };
  }

  return {
    status: data.discord_status,
    title: "Around, nothing running.",
    subtitle: "Good time to say hi.",
    ...avatar,
  };
}

function Artwork({ presence, active }: { presence: Presence; active: boolean }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const FallbackIcon = presence.fallbackIcon ?? GenericActivityIcon;
  const showImage = presence.image && failedSrc !== presence.image;

  return (
    <div className="relative size-7 shrink-0">
      <div
        key={presence.image ?? presence.title}
        className={cn(
          "absolute inset-0 flex items-center justify-center text-muted-foreground",
          styles.artworkEnter,
        )}
      >
        {showImage ? (
          <Image
            src={presence.image!}
            alt=""
            width={28}
            height={28}
            /* Local artwork rides the optimizer; remote Discord and Spotify
               images keep their direct URLs. */
            unoptimized={!presence.image!.startsWith("/")}
            className={cn(
              "size-full rounded-md object-cover",
              presence.status === "offline" && "grayscale",
            )}
            onError={() => setFailedSrc(presence.image)}
          />
        ) : (
          <FallbackIcon size={28} className="size-7" />
        )}
      </div>
      {presence.status && (
        <span aria-hidden="true" className="absolute -bottom-0.5 -right-0.5 size-2">
          {presence.status === "online" && active && (
            /* A slow halo says "live" without pulling focus from the quote. */
            <span
              className={cn(
                "absolute inset-0 rounded-full",
                statusDotColorMap.online,
                styles.onlineHalo,
              )}
            />
          )}
          <span
            key={presence.status}
            className={cn(
              "absolute inset-0 rounded-full ring-[1.5px] ring-background",
              statusDotColorMap[presence.status],
              styles.statusDotPop,
            )}
          />
        </span>
      )}
    </div>
  );
}

const STATIC_BAR_SCALES = [0.5, 0.9, 0.65] as const;

function ListeningBars({ active }: { active: boolean }) {
  return (
    <span aria-hidden="true" className="inline-flex h-2 shrink-0 items-end gap-px">
      {[0, 1, 2].map((bar) => (
        <span
          key={bar}
          className={cn(
            "h-full w-0.5 origin-bottom rounded-full bg-success",
            active && styles.listeningBar,
          )}
          style={
            active
              ? ({ animationDelay: `${bar * 160}ms` } as CSSProperties)
              : ({ transform: `scaleY(${STATIC_BAR_SCALES[bar]})` } as CSSProperties)
          }
        />
      ))}
    </span>
  );
}

const copyLabelOrder: CopyStatus[] = ["idle", "copied", "error"];

function CopyHandleButton() {
  const { status, copy } = useCopy();

  if (!discordSocial?.copyValue) {
    return null;
  }

  const handleCopy = () => {
    copy(discordSocial.copyValue!);
    trackEvent("social_handle_copied", {
      platform: discordSocial.platform,
      handle: discordSocial.handle,
      method: "click",
      location: "footer_discord_status",
    });
  };

  const labels: Record<CopyStatus, string> = {
    idle: discordSocial.handle,
    copied: "Copied!",
    error: "Copy failed",
  };
  const activeIndex = copyLabelOrder.indexOf(status);

  return (
    <>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={`Copy Discord username ${discordSocial.copyValue}`}
        className="micro-transition inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-md px-1.5 font-mono text-[10px] text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-foreground/20 motion-safe:active:scale-95"
      >
        <CopyStatusIcon
          status={status}
          className="size-3"
          idleIcon={<Image src="/discord.svg" alt="" width={12} height={12} />}
        />
        {/* Every label shares one grid cell, so the pill keeps the width of
            the longest label and the row never shifts while they roll. */}
        <span aria-hidden="true" className="hidden overflow-hidden sm:grid">
          {copyLabelOrder.map((labelStatus, index) => {
            const isActive = labelStatus === status;
            const offset = index < activeIndex ? -10 : 10;

            return (
              <span
                key={labelStatus}
                className={cn(
                  "col-start-1 row-start-1 whitespace-nowrap",
                  styles.copyLabel,
                  labelStatus === "copied" && "text-success",
                  labelStatus === "error" && "text-destructive",
                )}
                style={{
                  opacity: isActive ? 1 : 0,
                  transform: isActive ? "translateY(0)" : `translateY(${offset}px)`,
                }}
              >
                {labels[labelStatus]}
              </span>
            );
          })}
        </span>
      </button>
      <span className="sr-only" aria-live="polite">
        {status === "idle" ? "" : labels[status]}
      </span>
    </>
  );
}

export function PresenceCard({ poll }: { poll: boolean }) {
  const { data, error, isLoading } = useQuery<LanyardData>(
    "discord-status",
    fetchDiscordStatus,
    {
      staleTime: 60_000,
      gcTime: 600_000,
      refetchInterval: poll ? 30_000 : undefined,
      refetchOnWindowFocus: true,
    },
  );

  if (isLoading) {
    return <PresenceSkeleton />;
  }

  const presence = describePresence(error ? undefined : data);

  return (
    <div className="flex items-center gap-2.5">
      <Artwork presence={presence} active={poll} />
      <div className="relative min-w-0 flex-1">
        <div
          key={`${presence.title}\n${presence.subtitle}`}
          className={styles.presenceEnter}
        >
          <p className="truncate text-xs font-medium leading-tight tracking-tight text-foreground">
            {presence.title}
          </p>
          {presence.subtitle && (
            <p className="flex min-w-0 items-center gap-1.5 text-[11px] leading-tight text-muted-foreground">
              {presence.listening && <ListeningBars active={poll} />}
              <span className="truncate">{presence.subtitle}</span>
            </p>
          )}
        </div>
      </div>
      <CopyHandleButton />
    </div>
  );
}
