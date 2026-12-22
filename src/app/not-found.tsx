import Link from "next/link";
import { Compass } from "lucide-react";
import { BrandMark } from "@/components/brand-mark";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function GlobalNotFound() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col px-4 py-8 sm:px-6">
      <header className="mb-10">
        <BrandMark />
      </header>
      <Card accent="cream" className="p-7 text-center">
        <span className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-xl border-[3px] border-ink bg-brutal-yellow shadow-[3px_3px_0px_0px_#111111]">
          <Compass className="h-7 w-7 text-ink" strokeWidth={2.5} />
        </span>
        <h1 className="font-display text-3xl font-bold text-ink">
          Page not found
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm sm:text-base font-medium text-ink-muted">
          This page doesn&apos;t exist. Head back to create a new CrewDate link.
        </p>
        <div className="mt-6">
          <Button asChild size="lg">
            <Link href="/">Go Home</Link>
          </Button>
        </div>
      </Card>
    </main>
  );
}
