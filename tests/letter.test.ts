import assert from "node:assert/strict";
import { after, afterEach, before, beforeEach, describe, it, mock } from "node:test";
import { visitorCountConfig } from "@/config/visitor-count";
import { getLiveVisitorCount, getVisitorCount } from "@/lib/visitor-count";

describe("lib/github/stars", () => {
  const originalToken = process.env.GITHUB_TOKEN;
  const originalFetch = globalThis.fetch;
  let stars: typeof import("@/lib/github/stars");

  before(async () => {
    stars = await import("@/lib/github/stars");
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    if (originalToken === undefined) {
      delete process.env.GITHUB_TOKEN;
    } else {
      process.env.GITHUB_TOKEN = originalToken;
    }
  });

  after(() => {
    globalThis.fetch = originalFetch;
    if (originalToken === undefined) {
      delete process.env.GITHUB_TOKEN;
    } else {
      process.env.GITHUB_TOKEN = originalToken;
    }
  });

  it("MIN_VISIBLE_STARS is 50", () => {
    assert.equal(stars.MIN_VISIBLE_STARS, 50);
  });

  it("formatStars keeps numbers under 1000 as digits", () => {
    assert.equal(stars.formatStars(671), "671");
    assert.equal(stars.formatStars(999), "999");
  });

  it("formatStars abbreviates thousands with one truncated decimal", () => {
    assert.equal(stars.formatStars(1234), "1.2k");
    assert.equal(stars.formatStars(1999), "1.9k");
    assert.equal(stars.formatStars(2300), "2.3k");
  });

  it("getRepoStars resolves to null and never throws when fetch rejects", async () => {
    globalThis.fetch = (async () => {
      throw new Error("network down");
    }) as typeof fetch;
    assert.equal(
      await stars.getRepoStars("https://github.com/AdityaKodez/winkfold"),
      null,
    );
  });

  it("getRepoStars resolves to null on 403", async () => {
    globalThis.fetch = (async () =>
      new Response("rate limited", { status: 403 })) as typeof fetch;
    assert.equal(
      await stars.getRepoStars("https://github.com/AdityaKodez/winkfold"),
      null,
    );
  });

  it("getRepoStars resolves to null on an empty payload", async () => {
    globalThis.fetch = (async () =>
      new Response("{}", {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch;
    assert.equal(
      await stars.getRepoStars("https://github.com/AdityaKodez/winkfold"),
      null,
    );
  });

  it("getRepoStars returns the star count on a valid payload", async () => {
    globalThis.fetch = (async () =>
      new Response(JSON.stringify({ stargazers_count: 671 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch;
    assert.equal(
      await stars.getRepoStars("https://github.com/AdityaKodez/winkfold"),
      671,
    );
  });

  it("revalidates after 900 seconds by default and never with staticData", async () => {
    const seen: Array<Record<string, unknown> | undefined> = [];
    globalThis.fetch = (async (_input: unknown, init?: unknown) => {
      seen.push(init as Record<string, unknown> | undefined);
      return new Response(JSON.stringify({ stargazers_count: 671 }), {
        status: 200,
      });
    }) as typeof fetch;

    await stars.getRepoStars("https://github.com/AdityaKodez/winkfold");
    await stars.getRepoStars("https://github.com/AdityaKodez/winkfold", {
      staticData: true,
    });

    const read = (init: Record<string, unknown> | undefined) =>
      (init as { next?: { revalidate?: number | false } })?.next?.revalidate;
    assert.equal(read(seen[0]), 900);
    assert.equal(read(seen[1]), false);
  });

  it("sends a User-Agent header and Authorization only when the token is set", async () => {
    const seen: Array<Record<string, unknown> | undefined> = [];
    globalThis.fetch = (async (_input: unknown, init?: unknown) => {
      seen.push(init as Record<string, unknown> | undefined);
      return new Response(JSON.stringify({ stargazers_count: 1 }), {
        status: 200,
      });
    }) as typeof fetch;

    delete process.env.GITHUB_TOKEN;
    await stars.getRepoStars("https://github.com/AdityaKodez/winkfold");
    process.env.GITHUB_TOKEN = "test-token";
    await stars.getRepoStars("https://github.com/AdityaKodez/winkfold");

    const headerValue = (
      init: Record<string, unknown> | undefined,
      key: string,
    ) => {
      const headers = init?.headers as Record<string, string> | undefined;
      const match = Object.keys(headers ?? {}).find(
        (name) => name.toLowerCase() === key.toLowerCase(),
      );
      return match ? headers?.[match] : undefined;
    };

    assert.ok(headerValue(seen[0], "user-agent"));
    assert.equal(headerValue(seen[0], "authorization"), undefined);
    assert.equal(headerValue(seen[1], "authorization"), "Bearer test-token");
  });
});

describe("lib/letter", () => {
  const originalFetch = globalThis.fetch;
  const originalStatsKey = process.env.TRACWELL_API_KEY;
  const { baseline, projectId, from } = visitorCountConfig;
  const to = "2027-01-02";
  const report = {
    projectId,
    range: { from, to, timezone: "UTC" },
    metrics: { visitors: { value: 37, previous: 28 }, views: { value: 109 } },
  };
  let letter: typeof import("@/lib/letter");

  before(async () => {
    letter = await import("@/lib/letter");
  });

  beforeEach(() => {
    process.env.TRACWELL_API_KEY = "test-tracwell-key";
    mock.timers.enable({ apis: ["Date"], now: Date.parse(to + "T23:59:00Z") });
  });

  afterEach(() => {
    mock.timers.reset();
    globalThis.fetch = originalFetch;
    if (originalStatsKey === undefined) {
      delete process.env.TRACWELL_API_KEY;
    } else {
      process.env.TRACWELL_API_KEY = originalStatsKey;
    }
  });

  it("adds only Tracwell visitors since the first uncounted UTC day", async () => {
    let request: RequestInit | undefined;
    globalThis.fetch = async (_, init) => {
      request = init;
      const message = JSON.stringify({ result: { structuredContent: report } });
      return new Response(`event: message\r\ndata: ${message}\r\n\r\n`, {
        headers: { "Content-Type": "text/event-stream; charset=utf-8" },
      });
    };
    assert.equal(await getVisitorCount(), baseline + 37);
    assert.equal(request?.method, "POST");
    assert.equal(request?.redirect, "manual");
    assert.equal(request?.next?.revalidate, 900);
    assert.equal(request?.cache, "force-cache");
    assert.equal(
      new Headers(request?.headers).get("authorization"),
      "Bearer test-tracwell-key",
    );
    assert.deepEqual(JSON.parse(String(request?.body)).params, {
      name: "analytics_overview",
      arguments: { projectId, from, to },
    });
  });

  it("reuses the live count for 15 seconds and keeps it after a failure", async (t) => {
    t.mock.method(console, "error", () => {});
    let calls = 0;
    let status = 200;
    globalThis.fetch = async () => {
      calls += 1;
      return Response.json({ result: { structuredContent: report } }, { status });
    };
    assert.equal(await getLiveVisitorCount(), baseline + 37);
    assert.equal(await getLiveVisitorCount(), baseline + 37);
    assert.equal(calls, 1);

    status = 429;
    mock.timers.tick(15_000);
    assert.equal(await getLiveVisitorCount(), baseline + 37);
    assert.equal(await getLiveVisitorCount(), baseline + 37);
    assert.equal(calls, 2);
  });

  it("keeps the snapshot without fetching when the key is missing", async () => {
    delete process.env.TRACWELL_API_KEY;
    let called = false;
    globalThis.fetch = async () => {
      called = true;
      return Response.json({});
    };
    assert.equal(await getVisitorCount(), baseline);
    assert.equal(called, false);
  });

  it("rejects errors, mismatched reports and unsafe totals", async (t) => {
    t.mock.method(console, "error", () => {});
    const invalidReports = [
      { projectId: "another-project" },
      { range: { ...report.range, from: "2026-12-18" } },
      { range: { ...report.range, timezone: "Asia/Kolkata" } },
      ...[-1, 1.5, "37", Number.MAX_SAFE_INTEGER].map((value) => ({
        metrics: { visitors: { value } },
      })),
    ];
    for (const response of [
      new Response(null, { status: 429 }),
      new Response("invalid JSON"),
      Response.json({ result: { isError: true, structuredContent: report } }),
      ...invalidReports.map((data) =>
        Response.json({ result: { structuredContent: { ...report, ...data } } }),
      ),
    ]) {
      globalThis.fetch = async () => response;
      assert.equal(await getVisitorCount(), baseline);
    }
  });

  it("countWord spells numbers up to twelve", () => {
    assert.equal(letter.countWord(5), "five");
    assert.equal(letter.countWord(1), "one");
    assert.equal(letter.countWord(12), "twelve");
  });

  it("countWord falls back to digits after twelve", () => {
    assert.equal(letter.countWord(13), "13");
    assert.equal(letter.countWord(26), "26");
    assert.equal(letter.countWord(0), "0");
  });

  it("getLetterData counts 2026 projects and enabled components", async () => {
    globalThis.fetch = (async () => {
      throw new Error("offline in tests");
    }) as typeof fetch;
    const data = await letter.getLetterData();
    const { projectsConfig } = await import("@/config/projects");
    const { getEnabledComponents } = await import("@/config/components");
    assert.equal(data.year, 2026);
    assert.equal(
      data.productCount,
      projectsConfig.filter((p) => p.enabled !== false && p.year === 2026).length,
    );
    assert.ok(data.productCount > 0);
    assert.equal(data.componentCount, getEnabledComponents().length);
  });

  it("keeps the footer's repository count separate from Winkfold", async (t) => {
    t.mock.method(console, "error", () => {});
    globalThis.fetch = async (input) => {
      const url = String(input);
      if (url === "https://api.github.com/repos/AdityaKodez/adityaojha") {
        return Response.json({ stargazers_count: 0 });
      }
      if (url.endsWith("/winkfold")) {
        return Response.json({ stargazers_count: 671 });
      }
      return new Response(null, { status: 503 });
    };
    const data = await letter.getLetterData();
    assert.equal(data.siteStars, 0);
    assert.equal(data.winkfoldStars, 671);
  });

  it("getLetterData never throws when every remote source is down", async () => {
    globalThis.fetch = (async () => {
      throw new Error("offline in tests");
    }) as typeof fetch;
    const data = await letter.getLetterData({ staticData: true });
    assert.equal(data.winkfoldStars, null);
    assert.equal(data.siteStars, null);
    assert.equal(typeof data.visitors, "number");
    assert.ok(data.visitors > 0);
  });

  it("getLetterData marks every request static when staticData is true", async () => {
    const seen: Array<{ url: string; revalidate: unknown }> = [];
    globalThis.fetch = (async (input: unknown, init?: unknown) => {
      const url =
        typeof input === "string"
          ? input
          : input instanceof URL
            ? input.toString()
            : String((input as { url?: string })?.url);
      const revalidate = (
        init as { next?: { revalidate?: number | false } } | undefined
      )?.next?.revalidate;
      seen.push({ url, revalidate });
      if (url.includes("api.github.com")) {
        return new Response(JSON.stringify({ stargazers_count: 671 }), {
          status: 200,
        });
      }
      return Response.json({ result: { structuredContent: report } });
    }) as typeof fetch;

    const data = await letter.getLetterData({ staticData: true });
    assert.equal(data.visitors, baseline + 37);
    assert.ok(seen.some((entry) => entry.url.includes("api.github.com")));
    assert.ok(seen.some((entry) => entry.url === "https://tracwell.app/mcp"));
    for (const entry of seen) {
      assert.equal(
        entry.revalidate,
        false,
        `${entry.url} revalidated instead of staying static`,
      );
    }
  });
});

describe("config/letter", () => {
  it("letterConfig uses the exact identity values", async () => {
    const { letterConfig } = await import("@/config/letter");
    assert.equal(letterConfig.name, "Aditya Ojha");
    assert.equal(letterConfig.title, "Web developer, New Delhi");
    assert.equal(letterConfig.year, 2026);
    assert.match(letterConfig.xUrl, /^https:\/\/x\.com\//);
  });

  it("letterLinks keeps the exact order and ids", async () => {
    const { letterLinks } = await import("@/config/letter");
    assert.deepEqual(
      letterLinks.map((link) => link.id),
      ["email", "x", "github", "peerlist", "discord"],
    );
    for (const link of letterLinks) {
      assert.ok(link.label.length > 0, `missing label for ${link.id}`);
      assert.ok(link.href.length > 0, `missing href for ${link.id}`);
    }
  });

  it("affiliations list Capy, InstaBox, then Loops for Winkfold", async () => {
    const { affiliations } = await import("@/config/letter");
    assert.equal(affiliations.length, 2);

    assert.equal(affiliations[0].label, "Ambassador for");
    const ambassadorNames = affiliations[0].items.map((item) => item.name);
    assert.deepEqual(ambassadorNames, ["Capy", "InstaBox"]);
    assert.equal(affiliations[0].items[0].href, "https://capy.ai/?ref=01M40VMHPAK40P43PXNDSSFQTK");
    assert.equal(affiliations[0].items[1].href, "https://instabox.sh");

    assert.equal(affiliations[1].label, "Open source with");
    assert.equal(affiliations[1].items.length, 1);
    assert.equal(affiliations[1].items[0].name, "Loops");
    assert.equal(
      affiliations[1].items[0].href,
      "https://loops.so/open-source",
    );
    assert.equal(affiliations[1].items[0].note, "for Winkfold");

    for (const group of affiliations) {
      for (const item of group.items) {
        assert.ok(item.logo.length > 0, `missing logo for ${item.name}`);
      }
    }
  });
});
