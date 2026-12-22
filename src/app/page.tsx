import { CalendarCheck2, Link2, MessageCircle } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { CreateEventForm } from "@/components/create-event-form";
import { Footer } from "@/components/footer";
import { Badge } from "@/components/ui/badge";

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col px-4 py-6 sm:px-6 sm:py-12">
      <header className="mb-8 flex items-center justify-between gap-3">
        <BrandMark />
        <Badge variant="mint">Zero login</Badge>
      </header>

      <section className="mb-7 text-center sm:text-left">
        <h1 className="font-display text-[clamp(1.85rem,8.4vw,3rem)] sm:text-5xl font-bold leading-[1.1] tracking-tight text-ink">
          <span className="whitespace-nowrap">Find when everyone&apos;s</span>
          <br />
          <span className="mt-2 inline-block rounded-lg border-[3px] sm:border-2 border-ink bg-brutal-yellow px-3 py-0.5 shadow-[3px_3px_0px_0px_#111111] -rotate-1">
            available.
          </span>
        </h1>
        <p className="mx-auto sm:mx-0 mt-3.5 max-w-md text-sm sm:text-base font-semibold leading-snug text-ink/80">
          Ditch messy WhatsApp polls. Drop your dates, get the best day in
          seconds.
        </p>
      </section>

      <CreateEventForm />

      <section
        aria-label="How it works"
        className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3"
      >
        <div className="brutal-card-sm bg-surface p-3.5 flex sm:flex-col items-center sm:items-start gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-brutal-yellow">
            <Link2 className="h-4 w-4 text-ink" strokeWidth={2.75} />
          </span>
          <div>
            <p className="font-display text-sm font-bold text-ink">
              1. Share one link
            </p>
            <p className="text-xs font-medium text-ink-muted">
              No signups or apps to install.
            </p>
          </div>
        </div>

        <div className="brutal-card-sm bg-surface p-3.5 flex sm:flex-col items-center sm:items-start gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-brutal-mint">
            <CalendarCheck2 className="h-4 w-4 text-ink" strokeWidth={2.75} />
          </span>
          <div>
            <p className="font-display text-sm font-bold text-ink">
              2. Drop your range
            </p>
            <p className="text-xs font-medium text-ink-muted">
              Pick start &amp; end dates in 10s.
            </p>
          </div>
        </div>

        <div className="brutal-card-sm bg-surface p-3.5 flex sm:flex-col items-center sm:items-start gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-brutal-lavender">
            <MessageCircle className="h-4 w-4 text-ink" strokeWidth={2.75} />
          </span>
          <div>
            <p className="font-display text-sm font-bold text-ink">
              3. Copy to WhatsApp
            </p>
            <p className="text-xs font-medium text-ink-muted">
              One-tap summary of the top dates.
            </p>
          </div>
        </div>
      </section>

      <Footer className="mt-auto pt-8" />
    </main>
  );
}
