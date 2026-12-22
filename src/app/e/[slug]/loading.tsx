export default function EventLoading() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-24 pt-5 sm:px-6 sm:pt-8">
      <div className="mb-5 flex items-center justify-between">
        <div className="h-10 w-32 rounded-xl border-[3px] border-ink bg-brutal-yellow/70 animate-pulse" />
        <div className="h-7 w-14 rounded-md border-2 border-ink bg-surface animate-pulse" />
      </div>

      <div className="mb-5 space-y-2.5">
        <div className="h-9 w-3/4 rounded-lg bg-ink/15 animate-pulse" />
        <div className="h-5 w-1/2 rounded-md bg-ink/10 animate-pulse" />
      </div>

      <div className="brutal-card bg-surface p-5 space-y-4">
        <div className="h-6 w-40 rounded-md bg-ink/15 animate-pulse" />
        <div className="h-11 w-full rounded-lg border-2 border-ink/20 bg-brutal-cream animate-pulse" />
        <div className="h-64 w-full rounded-xl border-2 border-ink/20 bg-brutal-cream animate-pulse" />
        <div className="h-12 w-full rounded-lg border-2 border-ink/30 bg-brutal-yellow/60 animate-pulse" />
      </div>

      <div className="mt-6 space-y-3">
        <div className="h-6 w-32 rounded-md bg-ink/15 animate-pulse" />
        <div className="brutal-card h-32 bg-brutal-yellow/55 animate-pulse" />
        <div className="brutal-card h-28 bg-brutal-mint/55 animate-pulse" />
      </div>
    </main>
  );
}
