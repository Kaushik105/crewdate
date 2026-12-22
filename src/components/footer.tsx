import { Heart } from "lucide-react";
import { cn } from "@/lib/utils";

export function Footer({ className }: { className?: string }) {
  return (
    <footer
      className={cn(
        "mt-10 flex items-center justify-center border-t-2 border-ink/10 pt-5 pb-2 text-center text-xs sm:text-sm font-semibold text-ink-muted",
        className
      )}
    >
      <a
        href="https://github.com/Kaushik105"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg border-2 border-ink bg-brutal-yellow px-2.5 py-1.5 text-ink shadow-[2px_2px_0px_0px_#111111] brutal-press transition-colors sm:border-transparent sm:bg-transparent sm:text-ink-muted sm:shadow-none sm:hover:border-ink sm:hover:bg-brutal-yellow sm:hover:text-ink sm:hover:shadow-[2px_2px_0px_0px_#111111]"
      >
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="h-4 w-4 shrink-0 fill-current"
        >
          <path d="M12 .5C5.648.5.5 5.648.5 12c0 5.084 3.292 9.395 7.868 10.918.575.106.785-.25.785-.556 0-.274-.01-1.001-.016-1.964-3.2.695-3.875-1.542-3.875-1.542-.523-1.328-1.278-1.682-1.278-1.682-1.044-.714.079-.7.079-.7 1.155.081 1.762 1.186 1.762 1.186 1.026 1.758 2.692 1.25 3.347.956.104-.743.402-1.25.73-1.537-2.555-.291-5.242-1.278-5.242-5.687 0-1.256.449-2.283 1.185-3.088-.119-.291-.514-1.462.112-3.048 0 0 .966-.309 3.165 1.18A11.02 11.02 0 0 1 12 6.068c.978.004 1.963.132 2.882.388 2.197-1.489 3.161-1.18 3.161-1.18.628 1.586.233 2.757.114 3.048.738.805 1.183 1.832 1.183 3.088 0 4.42-2.692 5.393-5.255 5.678.413.356.781 1.057.781 2.13 0 1.538-.014 2.778-.014 3.155 0 .309.208.668.791.555C20.213 21.391 23.5 17.082 23.5 12 23.5 5.648 18.352.5 12 .5Z" />
        </svg>
        <span className="inline-flex items-center gap-1">
          <span>Built with</span>
          <Heart
            aria-label="love"
            className="h-3.5 w-3.5 shrink-0 fill-brutal-coral text-ink"
            strokeWidth={2.5}
          />
          <span>by</span>
          <span className="font-bold text-ink">Kaushik</span>
        </span>
      </a>
    </footer>
  );
}
