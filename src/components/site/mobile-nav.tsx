"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  CalendarDays,
  CircleHelp,
  Home,
  Images,
  LayoutDashboard,
  Map,
  Menu,
  MessageSquare,
  NotebookPen,
  ShoppingBag,
  Stamp,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { isActivePath, type NavLink } from "./nav-config";

const ICONS: Record<string, LucideIcon> = {
  "/": Home,
  "/trips": Map,
  "/planner": NotebookPen,
  "/calendar": CalendarDays,
  "/gallery": Images,
  "/feedback": MessageSquare,
  "/faq": CircleHelp,
  "/shop": ShoppingBag,
  "/admin": LayoutDashboard,
  "/profile": UserRound,
  "/trail": Stamp,
  "/signin": UserRound,
};

/** The phone menu: the last tab of the bottom bar opens every page of the site. */
export function MobileNav({ links, signedIn, className }: { links: NavLink[]; signedIn: boolean; className?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the menu after navigating.
  useEffect(() => setOpen(false), [pathname]);

  const all: NavLink[] = [
    { href: "/", label: "Home" },
    ...links,
    { href: "/shop", label: "Pickup shop" },
    ...(signedIn ? [{ href: "/trail", label: "Your trail passport" }, { href: "/profile", label: "Your trips and details" }] : [{ href: "/signin", label: "Sign in" }]),
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className={className} aria-label="Open the menu with all pages">
        <Menu className="size-5" aria-hidden="true" strokeWidth={1.75} />
        Menu
      </DialogTrigger>
      <DialogContent className="bottom-4 top-auto max-h-[85dvh] max-w-none translate-y-0 overflow-y-auto data-[state=open]:slide-in-from-bottom-4">
        <DialogTitle className="text-base">Menu</DialogTitle>
        <nav aria-label="Main">
          <ul className="grid grid-cols-2 gap-2">
            {all.map((link) => {
              const active = link.href === "/" ? pathname === "/" : isActivePath(pathname, link.href);
              const Icon = ICONS[link.href] ?? Menu;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-[4.5rem] flex-col justify-between gap-2 rounded-xl border p-3 text-sm font-semibold transition-colors hover:bg-white/[0.04]",
                      active ? "border-signal/60 text-signal" : "border-ridge text-mist",
                    )}
                  >
                    <Icon className="size-5" aria-hidden="true" />
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </DialogContent>
    </Dialog>
  );
}
