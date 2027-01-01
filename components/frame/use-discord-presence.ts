"use client";

import type { DiscordStatus, LanyardData } from "@/lib/discord-status";
import { useQuery } from "@/lib/react-query";

const POLL_MS = 60_000;
const STATUSES: readonly string[] = [
  "online",
  "idle",
  "dnd",
  "offline",
] satisfies DiscordStatus[];

async function fetchPresence(): Promise<LanyardData> {
  const response = await fetch("/api/discord-status");
  if (!response.ok) {
    throw new Error(`Discord status request failed with ${response.status}.`);
  }
  const data: unknown = await response.json();
  const presence = data as Partial<LanyardData> | null;
  if (
    !presence ||
    typeof presence.discord_status !== "string" ||
    !STATUSES.includes(presence.discord_status) ||
    !Array.isArray(presence.activities)
  ) {
    throw new Error("Discord status response has an unexpected shape.");
  }
  return presence as LanyardData;
}

/**
 * Live Discord presence for the letter line and the sleeping face. Both share
 * one cache entry, so they poll together. A failed poll hides the presence
 * rather than showing a stale song or status.
 */
export function useDiscordPresence(): LanyardData | undefined {
  const { data, error } = useQuery("discord-status", fetchPresence, {
    staleTime: POLL_MS,
    refetchInterval: POLL_MS,
  });
  return error ? undefined : data;
}
