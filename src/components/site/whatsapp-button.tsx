import { MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/** "Join our WhatsApp group": WhatsApp green, opens the invite link in WhatsApp. */
export function WhatsAppButton({ href, className, label = "Join our WhatsApp group" }: { href: string; className?: string; label?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex h-11 items-center gap-2 rounded-full bg-[#25d366] px-5 text-sm font-bold text-[#062b16] transition-colors hover:bg-[#3ee07a]",
        className,
      )}
    >
      <MessageCircle className="size-5" aria-hidden="true" />
      {label}
    </a>
  );
}
