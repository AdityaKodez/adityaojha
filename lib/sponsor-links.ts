/** Shared helpers for supporter links, used by the letter and the sections. */

export function withSponsorReferral(url: string): string {
  try {
    const parsed = new URL(url);
    parsed.searchParams.set("utm_source", "akoder.xyz");
    parsed.searchParams.set("utm_medium", "sponsor");
    return parsed.toString();
  } catch {
    return url;
  }
}

/** Round placeholder letter for a supporter without a logo. */
export function getSponsorInitial(name: string): string {
  const first = name.trim().charAt(0);
  return first ? first.toUpperCase() : "?";
}
