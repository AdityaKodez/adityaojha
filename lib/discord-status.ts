export type DiscordStatus = "online" | "idle" | "dnd" | "offline";

export type DiscordActivity = {
  id: string;
  name: string;
  type: number;
  state?: string;
  details?: string;
  application_id?: string;
  assets?: {
    large_image?: string;
    large_text?: string;
    small_image?: string;
    small_text?: string;
  };
};

export type DiscordSpotify = {
  track_id: string;
  song: string;
  artist: string;
  album: string;
  album_art_url: string;
};

export type LanyardData = {
  discord_status: DiscordStatus;
  activities: DiscordActivity[];
  spotify: DiscordSpotify | null;
  listening_to_spotify: boolean;
  discord_user?: { id: string };
};

export const statusDotColorMap: Record<DiscordStatus, string> = {
  online: "bg-green-500",
  idle: "bg-yellow-400",
  dnd: "bg-red-500",
  offline: "bg-gray-400",
};

/** Discord activity type numbers */
export const ActivityType = {
  PLAYING: 0,
  STREAMING: 1,
  LISTENING: 2,
  WATCHING: 3,
  CUSTOM: 4,
  COMPETING: 5,
} as const;

export function getPrimaryActivity(data: LanyardData): DiscordActivity | null {
  return (
    data.activities.find((activity) => activity.type !== ActivityType.CUSTOM) ??
    null
  );
}

export function getPrimaryActivityName(data: LanyardData): string | null {
  return getPrimaryActivity(data)?.name ?? null;
}

/**
 * Resolve a Discord activity asset image to a usable URL.
 * Lanyard returns assets in two formats:
 *  - "mp:external/<hash>/<url>" → external image
 *  - "<asset_id>" → Discord CDN app asset
 */
export function getActivityImageUrl(activity: DiscordActivity): string | null {
  const raw = activity.assets?.large_image;
  if (!raw) return null;

  if (raw.startsWith("mp:external/")) {
    // format: mp:external/<hash>/https/domain/path, where the scheme has
    // lost its "://" and has to get it back before wsrv.nl can fetch it.
    const urlPart = raw.slice("mp:external/".length);
    const slashIdx = urlPart.indexOf("/");
    if (slashIdx === -1) return null;
    const target = urlPart
      .slice(slashIdx + 1)
      .replace(/^(https?)\//, "$1://");
    return `https://wsrv.nl/?url=${encodeURIComponent(target)}&w=64&h=64`;
  }

  if (activity.application_id && !raw.includes(":")) {
    return `https://cdn.discordapp.com/app-assets/${activity.application_id}/${raw}.png?size=64`;
  }

  return null;
}

export type PresenceKind =
  | "music"
  | "coding"
  | "playing"
  | "streaming"
  | "watching"
  | "competing"
  | "generic";

/** One live sentence for the letter: `${lead} ${name}${tail}.` */
export type Presence = {
  kind: PresenceKind;
  lead: string;
  name: string;
  tail: string;
  href: string | null;
  image: string | null;
};

const CODING_APPS = new Set(["Visual Studio Code", "Code", "Cursor", "Zed"]);

const activityCopy: Record<number, { kind: PresenceKind; lead: string }> = {
  [ActivityType.PLAYING]: { kind: "playing", lead: "Right now I'm in" },
  [ActivityType.STREAMING]: { kind: "streaming", lead: "Right now I'm streaming" },
  [ActivityType.LISTENING]: { kind: "music", lead: "Right now I'm listening to" },
  [ActivityType.WATCHING]: { kind: "watching", lead: "Right now I'm watching" },
  [ActivityType.COMPETING]: { kind: "competing", lead: "Right now I'm competing in" },
};

const codingCopy = { kind: "coding", lead: "Right now I'm coding in" } as const;
const genericCopy = { kind: "generic", lead: "Right now I'm using" } as const;

/* The name is a nowrap link in a 350px column, so long titles get cut. */
function clip(text: string | undefined, limit: number): string {
  const chars = Array.from(text?.trim() ?? "");
  return chars.length > limit
    ? `${chars.slice(0, limit - 1).join("").trimEnd()}…`
    : chars.join("");
}

function profileUrl(data: LanyardData): string | null {
  const id = data.discord_user?.id;
  return id && /^\d{17,20}$/.test(id) ? `https://discord.com/users/${id}` : null;
}

function byline(artist: string | undefined): string {
  const first = clip(artist?.split(";")[0], 24);
  return first ? ` by ${first}` : "";
}

/**
 * Turn Lanyard presence into the letter's live sentence, or null when there
 * is nothing to say. Anything other than music wins over music, since music
 * usually plays alongside it. Activity details stay private except song and
 * artist, so editor file names and project names never reach the page.
 */
export function describePresence(data: LanyardData): Presence | null {
  if (data.discord_status === "offline") return null;

  const activities = data.activities.filter(
    (activity) => activity.type !== ActivityType.CUSTOM,
  );
  const activity =
    activities.find((entry) => entry.type !== ActivityType.LISTENING) ?? null;

  if (!activity && data.listening_to_spotify && data.spotify) {
    const { spotify } = data;
    const name = clip(spotify.song, 26);
    if (!name) return null;
    return {
      kind: "music",
      lead: activityCopy[ActivityType.LISTENING].lead,
      name,
      tail: byline(spotify.artist),
      href: spotify.track_id
        ? `https://open.spotify.com/track/${encodeURIComponent(spotify.track_id)}`
        : profileUrl(data),
      image: spotify.album_art_url || null,
    };
  }

  const current = activity ?? activities[0];
  if (!current) return null;

  const listening = current.type === ActivityType.LISTENING;
  const name = clip(listening ? current.details || current.name : current.name, 26);
  if (!name) return null;

  const copy = CODING_APPS.has(current.name)
    ? codingCopy
    : (activityCopy[current.type] ?? genericCopy);

  return {
    kind: copy.kind,
    lead: copy.lead,
    name,
    tail: listening && current.details ? byline(current.state) : "",
    href: profileUrl(data),
    image: getActivityImageUrl(current),
  };
}
