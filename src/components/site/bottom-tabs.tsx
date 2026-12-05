"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Home, Images, Map, LayoutDashboard, Users, MessageSquare, Globe } from "lucide-react";
import { cn } from "@/lib/utils";
import { MobileNav } from "./mobile-nav";
import { isActivePath, type NavLink } from "./nav-config";

/** The phone menu: four main pages and a Menu tab that opens every page. */
export function BottomTabs({ signedIn, links }: { signedIn: boolean; links: NavLink[] }) {
  const pathname = usePathname();
  const admin = pathname === "/admin" || pathname.startsWith("/admin/");
  const tabs = admin ? [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/trips", label: "Trips", icon: Map },
    { href: "/admin/members", label: "Members", icon: Users },
    { href: "/admin/feedback", label: "Feedback", icon: MessageSquare },
    { href: "/", label: "Website", icon: Globe },
  ] : [
    { href: "/", label: "Home", icon: Home },
    { href: "/trips", label: "Trips", icon: Map },
    { href: "/calendar", label: "Calendar", icon: CalendarDays },
    { href: "/gallery", label: "Gallery", icon: Images },
  ];
  const tabClass = "flex h-16 w-full flex-col items-center justify-center gap-1 text-[0.6875rem] font-semibold transition-colors";

  return (
    <nav
      aria-label={admin ? "Admin sections" : "Sections"}
      className="mobile-tab-dock fixed inset-x-0 bottom-0 z-40 border-t border-white/[0.08] bg-black/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <ul className="grid grid-cols-5">
        {tabs.map(({ href, label, icon: Icon }) => {
          const active = href === "/" || href === "/admin" ? pathname === href : isActivePath(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(tabClass, active ? "text-signal" : "text-lichen hover:text-mist")}
              >
                <Icon className="size-5" aria-hidden="true" strokeWidth={active ? 2.25 : 1.75} />
                {label}
              </Link>
            </li>
          );
        })}
        {admin ? null : (
          <li>
            <MobileNav links={links} signedIn={signedIn} className={cn(tabClass, "text-lichen hover:text-mist")} />
          </li>
        )}
      </ul>
    </nav>
  );
}
