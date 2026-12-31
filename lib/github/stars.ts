/* Live repository star counts for the letter and work pages. Follows the
   house fetch pattern in lib/visitor-count.ts: a timeout, validation,
   console.error on failure and a null result that callers render as a
   missing sentence instead of an invented number. */

export const MIN_VISIBLE_STARS = 50;

const USER_AGENT = "akoder-xyz";

function repoApiPath(repoUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(repoUrl);
  } catch {
    return null;
  }
  if (url.hostname !== "github.com" && url.hostname !== "www.github.com") {
    return null;
  }
  const parts = url.pathname.split("/").filter(Boolean);
  if (parts.length < 2) return null;
  return `${parts[0]}/${parts[1]}`;
}

export async function getRepoStars(
  repoUrl: string,
  options?: { staticData?: boolean },
): Promise<number | null> {
  const repoPath = repoApiPath(repoUrl);
  if (!repoPath) {
    console.error("Repo stars skipped: not a GitHub repository URL");
    return null;
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);

    const headers: Record<string, string> = {
      "User-Agent": USER_AGENT,
      Accept: "application/vnd.github+json",
    };
    const token = process.env.GITHUB_TOKEN;
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`https://api.github.com/repos/${repoPath}`, {
      next: { revalidate: options?.staticData ? false : 900 },
      headers,
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout));

    if (!response.ok) {
      console.error("Repo stars request failed:", response.status);
      return null;
    }

    const data = (await response.json()) as { stargazers_count?: unknown };
    const count = data.stargazers_count;
    if (
      typeof count !== "number" ||
      !Number.isSafeInteger(count) ||
      count < 0
    ) {
      console.error("Repo stars payload is missing a valid count");
      return null;
    }

    return count;
  } catch (error) {
    console.error(
      "Repo stars request failed:",
      error instanceof Error ? error.name : "Unknown error",
    );
    return null;
  }
}

export function formatStars(n: number): string {
  if (n < 1000) return String(n);
  const abbreviated = Math.floor(n / 100) / 10;
  return `${abbreviated}k`;
}
