import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ActivityType,
  describePresence,
  getActivityImageUrl,
  type DiscordActivity,
  type LanyardData,
} from "@/lib/discord-status";

const USER_ID = "1243105196477911061";

function presence(overrides: Partial<LanyardData>): LanyardData {
  return {
    discord_status: "online",
    activities: [],
    spotify: null,
    listening_to_spotify: false,
    discord_user: { id: USER_ID },
    ...overrides,
  };
}

function activity(overrides: Partial<DiscordActivity>): DiscordActivity {
  return { id: "a", name: "App", type: ActivityType.PLAYING, ...overrides };
}

describe("lib/discord-status", () => {
  it("says nothing while offline or without an activity", () => {
    assert.equal(describePresence(presence({ discord_status: "offline" })), null);
    assert.equal(
      describePresence(
        presence({ activities: [activity({ type: ActivityType.CUSTOM })] }),
      ),
      null,
    );
  });

  it("names the editor and keeps file details private", () => {
    const line = describePresence(
      presence({
        activities: [activity({ name: "Cursor", details: "Editing secret.tsx" })],
      }),
    );
    assert.equal(line?.kind, "coding");
    assert.equal(`${line?.lead} ${line?.name}${line?.tail}.`, "Right now I'm coding in Cursor.");
    assert.equal(line?.href, `https://discord.com/users/${USER_ID}`);
  });

  it("reads song and artist from a listening activity", () => {
    const line = describePresence(
      presence({
        discord_status: "dnd",
        activities: [
          activity({
            name: "Amazon Music",
            type: ActivityType.LISTENING,
            details: "E85",
            state: "Don Toliver",
          }),
        ],
      }),
    );
    assert.equal(
      `${line?.lead} ${line?.name}${line?.tail}.`,
      "Right now I'm listening to E85 by Don Toliver.",
    );
  });

  it("links Spotify tracks and lets other activities win over music", () => {
    const spotify = {
      track_id: "abc123",
      song: "A song title that is far too long for one line",
      artist: "First Artist; Second Artist",
      album: "Album",
      album_art_url: "https://i.scdn.co/image/art",
    };
    const music = describePresence(
      presence({ spotify, listening_to_spotify: true }),
    );
    assert.equal(music?.href, "https://open.spotify.com/track/abc123");
    assert.equal(music?.tail, " by First Artist");
    assert.ok(Array.from(music?.name ?? "").length <= 26);
    assert.ok(music?.name.endsWith("…"));

    const coding = describePresence(
      presence({
        spotify,
        listening_to_spotify: true,
        activities: [
          activity({ name: "Spotify", type: ActivityType.LISTENING }),
          activity({ name: "Visual Studio Code" }),
        ],
      }),
    );
    assert.equal(coding?.name, "Visual Studio Code");
  });

  it("drops the profile link when the user id is not a snowflake", () => {
    const line = describePresence(
      presence({ discord_user: { id: "nope" }, activities: [activity({})] }),
    );
    assert.equal(line?.href, null);
  });

  it("restores the scheme of external activity images", () => {
    assert.equal(
      getActivityImageUrl(
        activity({
          assets: {
            large_image:
              "mp:external/hash/https/m.media-amazon.com/images/I/art.jpg",
          },
        }),
      ),
      `https://wsrv.nl/?url=${encodeURIComponent("https://m.media-amazon.com/images/I/art.jpg")}&w=64&h=64`,
    );
    assert.equal(
      getActivityImageUrl(
        activity({ application_id: "1", assets: { large_image: "spotify:art" } }),
      ),
      null,
    );
  });
});
