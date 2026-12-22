"use client";

import * as React from "react";
import { Check, Copy, KeyRound, ShieldCheck, X } from "lucide-react";
import { hostClaimStorageKey } from "@/components/create-event-form";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { copyTextToClipboard } from "@/lib/clipboard";
import { buildWhatsAppInvite } from "@/lib/whatsapp";

export function HostBanner({
  slug,
  title,
  description,
  isHost,
  invalidHostParam,
}: {
  slug: string;
  title: string;
  description: string | null;
  isHost: boolean;
  invalidHostParam: boolean;
}) {
  const { toast } = useToast();
  const [dismissed, setDismissed] = React.useState(false);
  const [hostClaimPath, setHostClaimPath] = React.useState<string | null>(null);
  const [copiedInvite, setCopiedInvite] = React.useState(false);
  const [copiedHostLink, setCopiedHostLink] = React.useState(false);

  React.useEffect(() => {
    try {
      const saved = window.sessionStorage.getItem(hostClaimStorageKey(slug));
      if (saved) setHostClaimPath(saved);
    } catch {
      // Ignore storage access errors
    }
  }, [slug]);

  if (invalidHostParam && !isHost) {
    return (
      <Card accent="coral" compact className="mb-5 p-3.5 text-sm font-bold">
        That host link is invalid or expired. You can still add or view dates
        normally.
      </Card>
    );
  }

  if (!isHost || dismissed) return null;

  async function handleCopyInvite() {
    const origin = window.location.origin;
    const eventUrl = `${origin}/e/${slug}`;
    const text = buildWhatsAppInvite({ title, description, eventUrl });
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedInvite(true);
      toast("WhatsApp invite copied!", "success");
      setTimeout(() => setCopiedInvite(false), 1800);
    } else {
      toast("Couldn't copy automatically — copy the URL bar.", "error");
    }
  }

  async function handleCopyHostLink() {
    if (!hostClaimPath) return;
    const fullUrl = `${window.location.origin}${hostClaimPath}`;
    const ok = await copyTextToClipboard(fullUrl);
    if (ok) {
      setCopiedHostLink(true);
      toast("Private host link copied — keep it secret!", "info");
      setTimeout(() => setCopiedHostLink(false), 1800);
    } else {
      toast("Couldn't copy automatically.", "error");
    }
  }

  return (
    <Card accent="sky" className="relative mb-5 p-4 sm:p-5">
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss host banner"
        className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-lg border-2 border-ink bg-surface text-ink shadow-[2px_2px_0px_0px_#111111] brutal-press cursor-pointer hover:bg-brutal-cream"
      >
        <X className="h-4 w-4" strokeWidth={2.75} />
      </button>

      <div className="flex items-start gap-2.5 pr-10">
        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border-2 border-ink bg-surface">
          <ShieldCheck className="h-4 w-4 text-ink" strokeWidth={2.75} />
        </span>
        <div>
          <p className="font-display text-base font-bold leading-snug text-ink">
            You&apos;re the host
          </p>
          <p className="mt-0.5 text-xs sm:text-sm font-medium text-ink/85">
            Share the invite link in WhatsApp. You can delete troll or duplicate
            entries anytime.
          </p>
        </div>
      </div>

      <div className="mt-3.5 flex flex-col gap-2 sm:flex-row">
        <Button
          variant="primary"
          size="sm"
          onClick={handleCopyInvite}
          className="w-full sm:w-auto"
        >
          {copiedInvite ? (
            <>
              <Check className="h-4 w-4" strokeWidth={3} />
              Invite Copied!
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" strokeWidth={2.5} />
              Copy WhatsApp Invite Link
            </>
          )}
        </Button>

        {hostClaimPath && (
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopyHostLink}
            className="w-full sm:w-auto"
          >
            {copiedHostLink ? (
              <>
                <Check className="h-4 w-4" strokeWidth={3} />
                Host Link Copied!
              </>
            ) : (
              <>
                <KeyRound className="h-4 w-4" strokeWidth={2.5} />
                Copy Private Host Link
              </>
            )}
          </Button>
        )}
      </div>
    </Card>
  );
}
