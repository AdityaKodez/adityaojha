# agents.md

> Standing context for this repo. Read it before the first edit, and update it in
> the same commit whenever a convention changes.

## 1. House rules

Five rules sit above everything else.

1. **UI copy uses sentence case.** Capitalize the first letter of labels,
   buttons, headings, and empty states. Avoid `ALL-CAPS` shouting. Do not
   force strings to lowercase. Scope and exceptions in [§11 UI copy](#11-ui-copy).
2. **No em dashes.** Never use the em dash character (the long dash) in UI copy or documentation. Rewrite with a comma, colon, or period instead.
3. **One border per edge.** Never put a border on top of a border that already
   exists. See [§10 Borders](#10-borders).
4. **Scoped edits.** Change what was asked for. Unrelated files stay untouched,
   including work already sitting dirty in the tree.
5. **Ask before pushing.** At the end of every run, once the work is complete
   and verified, use the AskUserQuestion tool to ask whether to push the
   changes to GitHub. Only commit and push when the answer is yes. Never push
   without asking first.

Working style: finish the task, then report the result in a few lines. No
preamble, no recaps, no process commentary. When a detail is missing, take the
reasonable default, note the assumption, and keep moving.

## 2. What this is

A portfolio for Aditya Ojha (akoder.xyz) with a component showcase
at `/components` that doubles as a public shadcn registry. There is no runtime
database or user auth; site content lives in typed configuration, while Next.js
API route handlers power Dodo Payments sponsor checkout/webhook/claim flows
(committing supporter records via the GitHub Contents API), Discord presence,
and moderated component suggestions. Server components fetch Tracwell visitor
stats directly, and `/api/visitors` serves the live count that
`components/frame/visitor-ticker.tsx` polls every 15 seconds.

- Production: https://akoder.xyz
- Repository: github.com/AdityaKodez/adityaojha
- Deploy: Cloudflare Workers via OpenNext, with Vercel retained for rollback

## 3. Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16, App Router, React Server Components, Turbopack |
| UI | React 19 |
| Inline prompt editing | Tiptap 3.31.4, with inline context chips and plain text submission |
| Language | TypeScript 5, strict |
| Styling | Tailwind 4 via `@tailwindcss/postcss`, plus `@tailwindcss/typography` and `tw-animate-css` |
| Primitives | Radix UI and Base UI, vendored into `components/ui/`; Vaul for the mobile suggestion drawer |
| Motion | Motion 12 |
| Icons | Scribbles (`scribbles-icons` 1.0.1), fill weight (Search uses bold), for site controls via `components/shared/site-icons.tsx`; `lucide-react` remains in shared UI, published registry components, and demos. Custom sticker icons, illustrations, brand icons from `react-icons`, and local brand assets stay unchanged; do not use a global Scribbles provider |
| Fonts | Figtree 300/400/500 (body) via `--font-sans`, Quicksand via `--font-display` for Aditya's name, Geist Mono for code. DM Sans and Instrument Serif load only on component routes through `lib/preview-fonts.ts` for the `.component-preview` scope; OG TTFs in `lib/fonts/` |
| Theming | `next-themes`, class-based dark mode |
| Markdown | `react-markdown` (including `MarkdownAsync`) with `remark-gfm`, `rehype-pretty-code`, and Shiki |
| Tooling | ESLint 9 via `eslint-config-next`, shadcn CLI 4 |
| Analytics | Tracwell in private mode on akoder.xyz for the visitor counter, Vercel Analytics only on Vercel |

## 4. Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on http://localhost:3000 |
| `npm run lint` | ESLint across the repo |
| `npm test` | Automated unit and smoke tests via `node:test` |
| `npm run registry:build` | Runs `scripts/build-registry.mjs`, writes `public/r/*.json` |
| `npm run build` | Runs `prebuild` (registry build) then the production build |
| `npm run deploy` | Build with OpenNext, strip local env files and deploy to Cloudflare Workers. Use Node 22.19+ and production GitHub and Tracwell credentials for prerendering. Keep runtime secrets in Workers. |
| `npm run start` | Serves the production build |

There is no typecheck script; run `npx tsc --noEmit` directly.

## 5. Directory map

- `app/` owns routes, page metadata, share images, API handlers, and global styles.
- `components/frame/` contains SiteFrame, the sticky letter, supporters, the Stretch navbar and the sleeping face. Work has a dedicated component directory; /library renders the published Bookshelf from `components/ui/`, followed by bookmarks.
- `components/showcase/` owns the catalog, preview, installation controls and documentation UI. Published files live at the paths in registry.json.
- `lib/` contains server data, Markdown and registry helpers. Keep private design files in gitignored plans/.

## 6. Data layer

Use typed config in config/ for content. Site metadata and the longer About text live in site.ts. Letter copy, affiliations and social links live in letter.ts. Use navigation.ts for tabs, projects.ts and paintings.ts for Work, books.ts and bookmarks.ts for Library, testimonials.ts for quotes, and components.ts and playground.ts for demos. Shared types live in types.ts. Skills and experience remain available in text exports.

## 7. Content

Keep service offers, pricing for development and hiring calls out of all pages, metadata and text exports. The sponsor payment is independent. Never invent traffic or stars. lib/letter.ts uses GitHub stars and the visitor snapshot with live growth when available. Use build-time values on component detail routes because their source files exist only at build time on Workers.

## 8. Routes and sponsors

Work lives at /, Components at /components, Kind words at /testimonials and Library at /library. /books redirects permanently to /library. Projects open /project/[id] first. Keep /#projects and /#sponsors working.
All enabled supporters appear on /, /components, /testimonials and /sponsor. Preserve referral parameters, analytics and paid seat indices. Add manual supporters in config/sponsors.ts without a seat. The webhook and claim flow own sponsors.generated.json. Checkout uses a button that navigates to /api/sponsor-checkout. Never link to API routes in crawlable anchors or the sitemap.

## 9. Design system

Use semantic tokens for paper, ink, muted surfaces and secondary text. Pictures keep their colour by default. Keep registry previews scoped to .component-preview with their original palette and fonts.
Use SiteFrame with the home variant for Work and component variant with staticData for component details. The letter stays on the left above 820px, or above 1280px for component details. On narrower screens the home letter comes first and inner pages place details below the content. Standalone error, claim and 404 pages use SiteNavbar directly.
Keep the ao navbar, D theme shortcut, and the page-colour sleeping face. Respect reduced motion and keep navigation available without JavaScript.
Discord presence from `/api/discord-status` drives two spots through one shared poll in `components/frame/use-discord-presence.ts`: a live sentence after "I'm most active on X." and the sleeping face, awake when online or busy, drowsy when idle, asleep when offline. The sentence shows only activity names plus song and artist, never editor details.
Motion stays light: CSS only, opacity and translate, 0.5s or less, eased with `--motion-ease-standard`. The Bookshelf is the one 3D surface: CSS `preserve-3d` boxes that translate and rotate when a book opens, within the same 0.5s. `SiteFrame` fades its page content in on every route mount, and `.scroll-rise` (in `globals.css`) lifts cards in as they enter the viewport, using a scroll timeline where the browser supports it. Home staggers instead of fading as one block: the letter arrives line by line (`frame.module.css`), then the first work cards follow, each plate a step before its caption (`project-grid.module.css`). The one timing exception is the signature on home, which the pen writes stroke by stroke through SVG masks (`components/landing/signature.module.css`): it starts at 0.4s, finishes at about 2.6s, and is simply shown with reduced motion. Keep every entrance delay under 0.7s. All of it sits inside `prefers-reduced-motion: no-preference`. Keep the navbar outside any animated wrapper so its sticky and fixed positioning never meets a transformed ancestor. The hiker scene remains on the 404. Share cards are light: black ink on white, Aditya’s name in Quicksand, the ao logo, the title in Figtree Medium and a Figtree Light description (`lib/og/card.tsx`). The home card is only the large ao logo, black on white, as a static image in `public/images/og/home.png`.

## 10. Borders

Use one border per edge. Keep the page free of outer gutters and heading rules. Component cards and preview trays have no borders, rings or shadows. Preserve keyboard focus indicators and styles inside published demos.

## 11. UI copy

**UI copy uses sentence case.** Capitalize the first letter of labels, buttons,
headings, and empty states. Avoid `ALL-CAPS` shouting. Do not force strings
to lowercase.

```tsx
const TAB_LABELS: Record<Tab, string> = {
  preview: "Preview",
  code: "Code",
};
const EMPTY_STATE = "No activity right now.";
```

Guideline:

- tab labels, segmented controls, and collection switchers
- buttons and their state text (`Copy` → `Copied!` → `Copy failed`)
- tooltips, `aria-label`, `alt`, and `title` attributes
- status pills and empty states
- legends (heatmap `Less` / `More`)
- page and section headings rendered from code
- control labels and tooltips that live in `config/` (for example
  `themeTooltip: "Toggle theme"`)

Sentence case is the default. Title Case is fine for proper nouns and product
names. What to avoid is `ALL-CAPS` shouting and forcing every string to
lowercase.

Deliberately **excluded**, leave these as authored:

- **Proper nouns and brand names.** "GitHub", "Discord", "TypeScript",
  "Next.js", "React", "Visual Studio Code", city names, people's names.
- **Editorial content in `config/`.** The about body, services, workflow
  descriptions, testimonials, bookmark titles, project copy.
- **SEO and metadata.** `meta.title`, `titleTemplate`, OG image alt text,
  `generateMetadata` output, and the JSON-LD block in `app/layout.tsx`.
- **Keyboard key identifiers.** `"ArrowRight"`, `"Home"`, `"End"`, these are
  DOM `KeyboardEvent.key` values and must match exactly.
- **Console and thrown errors.** Internal diagnostics, not user-facing copy.
- **Demo fixture data** under `app/components/[id]/demos/`, sample content that
  exists to show a component working.

## 12. Typography

Use Figtree 300 for reading, 400 for links and 500 for headings and controls. Use Quicksand 700 through `--font-display` for Aditya's name. The desktop letter scales its spacing and body text (14px to 20px) with viewport height. Keep it sticky above 430px of viewport height and never give it an independent scroll area. On phones the letter stays at 19px. Use Geist Mono for code, Caveat for 404 notes and the letter's handwritten note, and DM Sans and Instrument Serif inside component previews only. The letter's signature is Mrs Saint Delafield converted to SVG outlines in `components/landing/signature.tsx`, so it loads no font.

## 13. Markdown rendering

Two surfaces render Markdown and they must stay in sync.

| Surface | Renderer | File |
| --- | --- | --- |
| Component docs at `/components/[id]` | `MarkdownAsync` from `react-markdown`, server-rendered | `app/components/[id]/page.tsx` |
| Project case studies | `MarkdownAsync` from `react-markdown`, server-rendered | `app/project/[id]/page.tsx` |

- Both pass the shared override map from `lib/markdown/markdown-components.tsx`.
  Never inline a second set of overrides.
- Props and item-field tables list required rows first, preserving authored
  order within the required and optional groups. Required rows show a small
  superscript label in the primary color beside the prop name.
- All `.prose` styling lives in `app/prose.css`. It
  has to stay unlayered: the typography plugin registers its rules through
  `addComponents`, so `.prose` ends up layered and loses to unlayered CSS
  regardless of specificity.
- Prose colors are mapped onto project tokens (`--foreground`,
  `--muted-foreground`, `--primary`, `--border`). That makes `prose-neutral`
  and `dark:prose-invert` in markup effectively inert, do not rely on them.

## 14. Registry pipeline

The site publishes its own shadcn registry. It is JSON served over HTTP, and
the `@akoder` namespace is listed in the official shadcn directory
(`ui.shadcn.com/r/registries.json`), so the CLI resolves it with no consumer
setup.

1. `registry.json` at the root is the catalog, name `akoder`, homepage
   akoder.xyz, and an `items` array. Each item declares `name`, `type`,
   `title`, `description`, `dependencies` (npm packages),
   `registryDependencies` (shadcn items such as `tooltip`), `files`, and a
   `docs` string.
2. `scripts/build-registry.mjs` reads the catalog, inlines each file's source,
   and writes `public/r/registry.json` plus one `public/r/<name>.json` per
   item. It runs on `prebuild`, so both hosts ship fresh JSON.
3. The install form shown to users is always the namespace form,
   `npx shadcn add @akoder/<name>`. `getAddCommands()` returns it per package
   manager, and the `docs` string of every item in `registry.json` carries it
   too. `getItemUrl()` returns the direct `https://akoder.xyz/r/<name>.json`
   form, which still works and is the fallback if the directory index ever
   fails, but it is deliberately not surfaced in any install block.

Rules:

- Never reintroduce a `components.json` setup step into UI copy. Because the
  namespace is indexed, there is nothing for a consumer to configure, and the
  old `getRegistrySetupSnippet()` helper was removed for that reason.
- Any edit to a file listed in `registry.json` must be followed by
  `npm run registry:build`, or the published JSON goes stale.
- The directory entry is also an input, not just an output. shadcn monitors it
  and publishes a `health` object per registry at
  `ui.shadcn.com/r/registries.json`. `lib/registry/registry-health.ts` (server-only)
  fetches that index hourly and `config/registry-health.ts` holds the shared
  types, labels, and points per breakdown component, so the pill strip under
  the catalog on `/components` is the published record rather than a claim. If
  the fetch or the parse fails, the strip renders nothing, by design.
- Published files must be self-contained. A consumer's project has no `config/`
  directory, no `@/config/*` imports, and no site-specific data. Inline data or
  accept it as props.
- Self-containment wins over the §9 token rule: published files may inline
  literal colors (hex/oklch) or use `var(--token, literal-fallback)` so they
  still render in projects that lack this site's tokens. Site-internal
  components still follow §9.
- Keep UI copy inside published components in sentence case too. It is part of the
  design language consumers are installing. Avoid uppercase shouting there as well.
- See registry.json for the current items.

## 15. Component showcase

- `config/components.ts` holds `componentRegistry` plus two helpers:
  `findComponent(id)` skips disabled entries, and `getEnabledComponents()`
  returns enabled entries sorted by `order`.
- Catalog cards use a muted 28px tray, 16px padding and a paper stage with 18px radius. LiveStage mounts nearby demos. Snake and Command palette require Play and unmount offscreen. Keep the open and install controls independent of the demo.
- Preserve the rotating install command, package manager preference and install analytics.
- The suggestion flow (`components/showcase/component-suggestion.tsx`) is
  currently kept out of the catalog while its entry point is reconsidered.
  It uses a dialog on desktop and a Vaul drawer on mobile, and POSTs to
  `/api/component-suggestion`, which
  moderates (heuristics plus Jev when `TYPESAFE_API_KEY` is set) and forwards
  to the Discord webhook. Moderation rejects answer 200 with a fake success
  so abusers get no signal. The X handle is required; success copy says we
  will contact that handle about progress.
- Each entry points at a live demo under `app/components/[id]/demos/` and a
  Markdown doc under `content/components/`.
- Set `enabled: false` to hide an entry without deleting it.
- To add a component: write the doc file, write the demo file, add the catalog
  entry, and, if it should be installable, add the file to `registry.json`.
- `config/playground.ts` holds one optional control schema per component. When
  an entry exists, the detail page renders a props panel under the preview. The
  panel only ever feeds the live preview: the props table in the Markdown doc is
  static and is never generated from the schema, so the two can drift and that
  is accepted.
- Adding a schema means three edits: the entry in `config/playground.ts`, a
  props signature on the demo (`Partial<XProps> = {}`, so the detail page
  renders the same defaults), and an `as ComponentType<Record<string, unknown>>`
  cast on that demo's loader in `components/showcase/component-demo.tsx`, which
  is the one place the untyped props channel is widened.
- Demo props must default to what the home teaser renders today, so the first
  paint of a component does not change when it gains a schema.
- Keep panel control keys identical to the documented prop names: the copied
  snippet is built from them.
- Props controls sit directly after the preview.

## 16. Environment

The /library page and the published bookshelf demo render the same Bookshelf from config/books.ts. Keep the reusable shelf self-contained and preserve its cover and spine assets.

| Variable | Used by | Behaviour when missing |
| --- | --- | --- |
| `GITHUB_TOKEN` | `lib/github/stars.ts` | Public star counts use the unauthenticated limit |
| `DISCORD_USER_ID` | `app/api/discord-status/route.ts` | Falls back to a hardcoded user id |
| `TRACWELL_API_KEY` | `lib/visitor-count.ts`, read analytics for Aditya Ojha at build time and in Workers | The letter shows the saved historical total without live growth |
| `DODO_PAYMENTS_API_KEY` | `app/api/sponsor-checkout/route.ts`, `app/api/sponsor-claim/route.ts` | The claim-a-seat CTA degrades and the claim route refuses to verify payments |
| `DODO_WEBHOOK_KEY` | `app/api/dodo-webhook/route.ts` | The webhook rejects everything with a 500, so Dodo retries |
| `SPONSOR_GITHUB_TOKEN` | `lib/sponsor-store.ts` | Paid seats cannot be committed; nothing rendered changes |
| `DODO_ORBIT_SEAT_PRODUCT_ID` | `config/sponsors.ts` | Checkout sessions cannot be created, the CTA degrades |
| `DODO_PAYMENTS_MODE` | `app/api/sponsor-checkout/route.ts`, `app/api/sponsor-claim/route.ts`, `app/api/dodo-webhook/route.ts` | Optional, set to `test` to hit `test.dodopayments.com` |

Gotchas:

- Workers serves `public/` and `/_next/static/` without running Next, so
  `headers()` in `next.config.ts` does not reach those files. Set their cache
  headers in `public/_headers`, and keep the two lists in step for Vercel.
- `open-next.config.ts` needs its Durable Object queue
  (`NEXT_CACHE_DO_QUEUE` in `wrangler.jsonc`). Without it, revalidated pages
  stay frozen at their deploy-time content and are always served stale.
  A failed GitHub fetch throws during a refresh so the last good page stays.
- Client components on shared routes import brand glyphs from
  `components/shared/brand-icons.tsx`, not `react-icons`, which would ship
  every icon other routes use from the same set.
- A dev server is normally already running on http://localhost:3000. Starting a
  second one fails with "Another next dev server is already running", reuse
  the existing one rather than switching ports.
- `next build` cannot run in the sandbox: Turbopack's cleanup of
  `.next/turbopack` trips the bulk-delete guard. Validate with
  `npx tsc --noEmit` and the dev server instead.
- `var(--font-mono)` does not work in hand-written CSS. `@theme inline` makes
  Tailwind inline the value instead of emitting the variable, so use the
  `font-mono` utility or `var(--font-geist-mono)`.
- `plans/` is gitignored and is not part of the shipped site.
- Workers rejects `fetch` with `redirect: "error"`, although Node accepts it.
  Use `"manual"` and treat a non-OK response as a failure.

## 17. Definition of done

1. `npx tsc --noEmit`
2. `npm run lint`
3. `npm run registry:build` if any file referenced by `registry.json` changed
4. Check the result in the dev server on http://localhost:3000
5. Update this file if a convention changed

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
