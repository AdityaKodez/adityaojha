/**
 * Inner column for the /components route.
 *
 * Same shell the other routes use: the root layout draws the frame, outer
 * vertical borders, and gutters; this supplies the scrolling column.
 */
export function ComponentsShell({ children }: { children: React.ReactNode }) {
  return (
    <main
      id="main-content"
      className="relative flex min-h-dvh w-full flex-col gap-y-4 overflow-x-clip bg-background pt-[env(safe-area-inset-top)] xl:overflow-x-visible"
    >
      {children}
    </main>
  );
}
