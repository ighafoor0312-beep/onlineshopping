"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BRAND } from "@/lib/catalog";
import { useStore } from "@/lib/store";
import { BagIcon, HeartIcon, SearchIcon, SparkIcon, UserIcon } from "./Icons";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/shop?collection=afghan-heritage", label: "Collections", match: "/collections" },
  { href: "/stylist", label: "My Style", icon: true },
  { href: "/#about", label: "About", match: "/about" },
];

export function Header() {
  const path = usePathname();
  const { bag, wishlist, setBagOpen } = useStore();
  const count = bag.reduce((n, l) => n + l.qty, 0);
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 md:px-8">
        <Link href="/" className="font-display text-lg font-semibold tracking-[0.32em]">{BRAND}</Link>
        <nav aria-label="Main" className="hidden items-center gap-8 text-sm md:flex">
          {NAV.map((n) => {
            const active = n.href === "/" ? path === "/" : path.startsWith(n.match ?? n.href.split("?")[0]) || (n.icon && path.startsWith("/style-dna"));
            return (
              <Link key={n.label} href={n.href} className={`flex items-center gap-1.5 transition-colors hover:text-ink ${active ? "text-ink" : "text-muted"}`}>
                {n.icon ? <SparkIcon width={15} height={15} className="text-olive" /> : null}
                {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-1">
          <Link href="/shop" aria-label="Search" className="rounded-full p-2 text-muted hover:text-ink"><SearchIcon /></Link>
          <Link href="/saved" aria-label={`Wishlist, ${wishlist.length} items`} className="relative hidden rounded-full p-2 text-muted hover:text-ink sm:block">
            <HeartIcon />
            {wishlist.length ? <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-olive" /> : null}
          </Link>
          <Link href="/style-dna" aria-label="Account and Style DNA" className="hidden rounded-full p-2 text-muted hover:text-ink sm:block"><UserIcon /></Link>
          <button onClick={() => setBagOpen(true)} aria-label={`Shopping bag, ${count} items`} className="relative rounded-full p-2 text-muted hover:text-ink">
            <BagIcon />
            {count ? <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-ink px-1 text-[10px] font-medium text-bg">{count}</span> : null}
          </button>
        </div>
      </div>
    </header>
  );
}
