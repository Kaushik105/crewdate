import Link from "next/link";
import { CalendarRange } from "lucide-react";
import { cn } from "@/lib/utils";

export function BrandMark({
  className,
  href = "/",
}: {
  className?: string;
  href?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2 rounded-xl border-[3px] border-ink bg-brutal-yellow px-3 py-1.5 font-display text-lg font-bold tracking-tight text-ink shadow-[3px_3px_0px_0px_#111111] brutal-press w-fit",
        className
      )}
    >
      <CalendarRange className="h-5 w-5" strokeWidth={2.75} />
      <span>CrewDate</span>
    </Link>
  );
}
