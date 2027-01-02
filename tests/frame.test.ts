import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

const ROOT = process.cwd();

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...walk(full));
    } else if (/\.(ts|tsx|css)$/.test(entry)) {
      out.push(full);
    }
  }
  return out;
}

describe("frame navigation", () => {
  it("navigation items are Work, Components, Kind words and Library in order", async () => {
    const { navigationItems } = await import("@/config/navigation");
    assert.deepEqual(
      navigationItems
        .slice()
        .sort((a, b) => a.order - b.order)
        .map((item) => [item.label, item.href]),
      [
        ["Work", "/"],
        ["Components", "/components"],
        ["Kind words", "/testimonials"],
        ["Library", "/library"],
      ],
    );
  });

  it("isNavigationItemActive marks Work on / and project pages", async () => {
    const { isNavigationItemActive } = await import("@/config/navigation");
    const work = { id: "work", label: "Work", href: "/", order: 0 };

    assert.equal(isNavigationItemActive(work, "/"), true);
    assert.equal(isNavigationItemActive(work, "/project/trazo"), true);
    assert.equal(isNavigationItemActive(work, "/components"), false);
    assert.equal(
      isNavigationItemActive(
        { id: "components", label: "Components", href: "/components", order: 1 },
        "/components",
      ),
      true,
    );
    assert.equal(
      isNavigationItemActive(
        { id: "components", label: "Components", href: "/components", order: 1 },
        "/components/snake",
      ),
      true,
    );
    assert.equal(
      isNavigationItemActive(
        { id: "components", label: "Components", href: "/components", order: 1 },
        "/",
      ),
      false,
    );
    assert.equal(
      isNavigationItemActive(
        { id: "library", label: "Library", href: "/library", order: 3 },
        "/library",
      ),
      true,
    );
  });
});

describe("navbar eye gestures", () => {
  it("detects quick horizontal and vertical shakes and allows time to recover", async () => {
    const { createShakeDetector } = await import("@/components/frame/pointer-shake");
    const shake = createShakeDetector();
    const sweep = [0, 80, 0, 80, 0];
    assert.deepEqual(
      sweep.map((x, i) => shake(x, 0, i * 90)),
      [false, false, false, false, true],
    );
    assert.ok(sweep.every((y, i) => !shake(0, y, 500 + i * 90)));
    assert.deepEqual(
      sweep.map((y, i) => shake(0, y, 2500 + i * 90)),
      [false, false, false, false, true],
    );
  });

  it("ignores jitter, one-way sweeps and leisurely reversals", async () => {
    const { createShakeDetector } = await import("@/components/frame/pointer-shake");
    const shake = createShakeDetector();
    for (let i = 0; i < 60; i++) {
      assert.equal(shake(i * 16, i % 2 ? 12 : 0, i * 10), false);
    }
    for (let i = 0; i < 8; i++) {
      assert.equal(shake(i % 2 ? 400 : 0, 0, 1000 + i * 380), false);
    }
  });
});

describe("frame visual system", () => {
  it("uses Quicksand for Aditya's name", () => {
    assert.match(readFileSync("app/layout.tsx", "utf8"), /Quicksand/);
    const css = readFileSync("components/frame/frame.module.css", "utf8");
    assert.match(css, /font-family:\s*var\(--font-display\)/);
    assert.match(css, /font-weight:\s*700/);
  });

  it("keeps the desktop sleeping-face footer compact", () => {
    const css = readFileSync("components/frame/frame.module.css", "utf8");
    assert.match(css, /height:\s*clamp\(220px, 32vh, 320px\)/);
    assert.match(css, /--d:\s*min\(30vw, 36vh\)/);
    assert.match(css, /padding:\s*var\(--content-top\) 0 72px/);
  });

  it("pins the desktop letter and navbar at their initial positions", () => {
    const frame = readFileSync("components/frame/frame.module.css", "utf8");
    const navbar = readFileSync("components/frame/site-navbar.module.css", "utf8");
    assert.match(frame, /\.letter\s*\{[^}]*position:\s*sticky;\s*top:\s*0;/);
    assert.match(frame, /\.content\s*\{[^}]*--content-top:\s*32px;/);
    assert.match(navbar, /\.barRow\s*\{[^}]*top:\s*var\(--content-top\);/);
  });

  it("keeps the letter out of its own scroll container", () => {
    const css = readFileSync("components/frame/frame.module.css", "utf8");
    assert.doesNotMatch(css, /\.letter\s*\{[^}]*overflow(?:-y)?:\s*(auto|scroll)/);
  });
});

describe("frame supporters", () => {
  it("getSponsorInitial uppercases the first letter", async () => {
    const { getSponsorInitial } = await import("@/lib/sponsor-links");
    assert.equal(getSponsorInitial("vakh"), "V");
    assert.equal(getSponsorInitial("Anubhav Choubey"), "A");
    assert.equal(getSponsorInitial(""), "?");
  });

  it("withSponsorReferral keeps referral parameters", async () => {
    const { withSponsorReferral } = await import("@/lib/sponsor-links");
    const url = withSponsorReferral("https://vakh.com/");
    const parsed = new URL(url);
    assert.equal(parsed.searchParams.get("utm_source"), "akoder.xyz");
    assert.equal(parsed.searchParams.get("utm_medium"), "sponsor");
  });
});

describe("the frame never asks for work", () => {
  const files = [
    ...walk(path.join(ROOT, "app")),
    ...walk(path.join(ROOT, "components", "frame")),
  ];

  it("no file under app/ or components/frame/ offers work", () => {
    const pattern = /open to work|hire me/i;
    const offenders = files.filter((file) =>
      pattern.test(readFileSync(file, "utf8")),
    );
    assert.deepEqual(
      offenders.map((file) => path.relative(ROOT, file)),
      [],
    );
  });
});

describe("page composition", () => {
  it("includes the shared supporter row on all four sponsor pages", () => {
    for (const route of ["", "components/", "testimonials/", "sponsor/"]) {
      assert.match(readFileSync(`app/${route}page.tsx`, "utf8"), /<SiteFrame[ >]/);
    }
    const frame = readFileSync("components/frame/site-frame.tsx", "utf8");
    assert.match(frame, /<Letter /);
    assert.match(frame, /<LetterDetails /);
    assert.match(readFileSync("components/frame/letter.tsx", "utf8"), /<LetterDetails /);
    assert.match(readFileSync("components/frame/letter-details.tsx", "utf8"), /<SupportersRow[ />]/);
  });

  it("keeps component detail pages on build-time data", () => {
    const detail = readFileSync("app/components/[id]/page.tsx", "utf8");
    assert.doesNotMatch(detail, /export const revalidate/);
    assert.match(detail, /<SiteFrame variant="component" staticData>/);
  });

  it("links the former bookshelf entry to Library", async () => {
    const { bookshelfConfig } = await import("@/config/books");
    assert.equal(bookshelfConfig.href, "/library");
    assert.doesNotMatch(readFileSync("components/shared/site-command-palette.tsx", "utf8"), /#bookshelf/);
  });
});
