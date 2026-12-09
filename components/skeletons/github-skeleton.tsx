export function GitSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden border-t border-dashed p-2 motion-safe:animate-pulse"
    >
      <div className="pb-1">
        <div
          className="mt-6 h-[91px] w-[689px]"
          style={{
            backgroundImage:
              "radial-gradient(circle, var(--muted) 4.5px, transparent 4.7px)",
            backgroundSize: "13px 13px",
          }}
        />
      </div>
      <div className="mt-2 flex h-4 items-center justify-center">
        <div className="h-2 w-24 rounded-md bg-muted" />
      </div>
    </div>
  );
}
