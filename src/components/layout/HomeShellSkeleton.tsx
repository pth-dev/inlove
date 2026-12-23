import { AppShell } from "./AppShell";

export function HomeShellSkeleton() {
  return (
    <div className="fixed inset-0 h-dvh w-full overflow-hidden bg-canvas text-ink">
      <AppShell className="justify-between gap-2.5">
        <div className="flex shrink-0 items-center justify-between py-0.5">
          <div className="flex h-11 w-32 items-center gap-2 rounded-full border border-line bg-surface p-1 pr-3">
            <span className="size-9 animate-pulse rounded-full bg-surface-high" />
            <span className="h-3 w-14 animate-pulse rounded-full bg-surface-high" />
          </div>
          <div className="h-9 w-24 animate-pulse rounded-full border border-line bg-surface" />
          <div className="size-11 animate-pulse rounded-full border border-line bg-surface" />
        </div>

        <div className="flex min-h-0 flex-1 flex-col justify-between gap-2.5">
          <div className="flex min-h-0 flex-1 items-center justify-center">
            <div className="aspect-square w-full max-w-[min(100%,46dvh)] animate-pulse rounded-frame border border-line bg-surface" />
          </div>

          <div className="flex shrink-0 items-center justify-center gap-1.5 py-0.5">
            <span className="h-8 w-14 animate-pulse rounded-full bg-surface-high" />
            <span className="h-8 w-18 animate-pulse rounded-full bg-surface-high" />
            <span className="h-8 w-20 animate-pulse rounded-full bg-surface-high" />
          </div>

          <div className="grid shrink-0 grid-cols-3 items-center justify-items-center py-1">
            <span className="size-12 animate-pulse rounded-full border border-line bg-surface" />
            <span className="flex size-20 items-center justify-center rounded-full border-4 border-secondary p-1.5">
              <span className="size-full rounded-full bg-surface-high" />
            </span>
            <span className="size-12 animate-pulse rounded-full border border-line bg-surface" />
          </div>
        </div>

        <div className="mx-auto grid h-[58px] w-full max-w-app shrink-0 grid-cols-6 items-center rounded-[26px] border border-line bg-nav px-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <span
              key={idx}
              className="mx-auto size-6 animate-pulse rounded-full bg-surface-high"
            />
          ))}
        </div>
      </AppShell>
    </div>
  );
}
