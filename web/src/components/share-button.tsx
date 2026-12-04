"use client";

import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/** Native share sheet on phones; copy the link elsewhere. */
export function ShareButton({ title, label, copied, error }: { title: string; label: string; copied: string; error: string }) {
  return (
    <Button
      variant="glass"
      size="icon-xl"
      aria-label={label}
      onClick={async () => {
        const url = location.href;
        if (navigator.share) {
          await navigator.share({ title, url }).catch(() => {});
          return;
        }
        await navigator.clipboard.writeText(url).then(
          () => toast.success(copied),
          () => toast.error(error),
        );
      }}
    >
      <Share2 aria-hidden />
    </Button>
  );
}
