/**
 * Demos that listen to the keyboard for the whole page. On `/components` they
 * stay quiet behind a Play button so arrow keys and Space keep scrolling the
 * catalog; they mount only when a visitor presses Play, and unmount again
 * once their card leaves the screen.
 *
 * Kept in its own dependency-free module so tests can read it without
 * evaluating the client-side stage and its font imports.
 */
export const PRESS_TO_PLAY: ReadonlySet<string> = new Set([
  "snake",
  "command-palette",
]);
