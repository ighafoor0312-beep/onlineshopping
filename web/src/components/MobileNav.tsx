"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { GridIcon, HangerIcon, HomeIcon, SparkIcon, UserIcon } from "./Icons";

const ITEMS = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/shop", label: "Discover", Icon: GridIcon },
  { href: "/stylist", label: "Stylist", Icon: SparkIcon, primary: true },
  { href: "/saved", label: "Wardrobe", Icon: HangerIcon },
  { href: "/style-dna", label: "Profile", Icon: UserIcon },
];

export function MobileNav() {
  const path = usePathname();
  return (
    <nav aria-label="Mobile" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-bg/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {ITEMS.map(({ href, label, Icon, primary }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} className={`flex flex-col items-center gap-1 py-2.5 text-[11px] ${active ? "text-ink" : "text-muted"}`}>
                {primary ? (
                  <span className={`-mt-5 grid h-11 w-11 place-items-center rounded-full ${active ? "bg-ink text-bg" : "bg-olive text-white"} shadow-sm`}>
                    <Icon />
                  </span>
                ) : (
                  <Icon />
                )}
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
