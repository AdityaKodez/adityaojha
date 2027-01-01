/**
 * Reconciled January 1, 2027. Each UTC day uses one source only.
 *
 * Through Oct 26, 2026: old Vercel project (10,159 minus 15 on Oct 27).
 * Oct 27 to Dec 8: Talvess visitors, before collection dropped on Dec 9.
 * Dec 9 to 17: Vercel production daily visitors (137 + 156 + 215 + 200
 * + 98 + 30). No traffic recorded Dec 15 to 17. No estimate added.
 * Dec 18 to 31: Tracwell private-mode visitors from its first event.
 *
 * Before Tracwell history expires, roll completed UTC days into the
 * baseline and advance "from" to the first day still to be counted.
 */
export const visitorCountConfig = {
  baseline: 10_144 + 11_333 + 836 + 2_047,
  projectId: "eb45380c-1776-4446-8518-ac56faa9b2d3",
  from: "2027-01-01",
} as const;
