"use client";

import * as React from "react";
import { Check, Copy, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { copyTextToClipboard } from "@/lib/clipboard";
import type { OverlapSpan } from "@/lib/overlap";
import type { SanitizedParticipant } from "@/lib/types";
import { buildWhatsAppSummary } from "@/lib/whatsapp";

export function WhatsAppCopyButton({
  slug,
  title,
  spans,
  participants,
  sticky = false,
}: {
  slug: string;
  title: string;
  spans: OverlapSpan[];
  participants: SanitizedParticipant[];
  sticky?: boolean;
}) {
  const { toast } = useToast();
  const [copied, setCopied] = React.useState(false);

  async function handleCopy() {
    const eventUrl = `${window.location.origin}/e/${slug}`;
    const summary = buildWhatsAppSummary({
      title,
      spans,
      participants,
      eventUrl,
    });
    const ok = await copyTextToClipboard(summary);
    if (ok) {
      setCopied(true);
      toast("Copied! Paste it into WhatsApp.", "success");
      setTimeout(() => setCopied(false), 2000);
    } else {
      toast("Couldn't copy automatically — try selecting manually.", "error");
    }
  }

  if (sticky) {
    return (
      <div className="fixed inset-x-0 bottom-0 z-40 border-t-[3px] border-ink bg-canvas/95 px-4 py-3 backdrop-blur-sm sm:hidden">
        <div className="mx-auto max-w-2xl">
          <Button
            variant={copied ? "mint" : "primary"}
            size="lg"
            onClick={handleCopy}
            className="w-full"
          >
            {copied ? (
              <>
                <Check className="h-5 w-5" strokeWidth={3} />
                Copied!
              </>
            ) : (
              <>
                <MessageCircle className="h-5 w-5" strokeWidth={2.75} />
                Copy for WhatsApp
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <Button
      variant={copied ? "mint" : "primary"}
      size="lg"
      onClick={handleCopy}
      className="w-full"
    >
      {copied ? (
        <>
          <Check className="h-5 w-5" strokeWidth={3} />
          Copied!
        </>
      ) : (
        <>
          <Copy className="h-5 w-5" strokeWidth={2.75} />
          Copy for WhatsApp
        </>
      )}
    </Button>
  );
}
