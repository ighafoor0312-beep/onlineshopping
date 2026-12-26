import Link from "next/link";
import { BRAND } from "@/lib/catalog";

export function Footer() {
  return (
    <footer id="about" className="mt-24 border-t border-line">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-4 md:px-8">
        <div className="md:col-span-2">
          <p className="font-display text-lg font-semibold tracking-[0.32em]">{BRAND}</p>
          <p className="mt-4 max-w-sm font-serif text-xl italic leading-snug text-muted">
            Less searching. Better outfits. A style that feels like yours.
          </p>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-medium">Shop</p>
          <ul className="space-y-2 text-muted">
            <li><Link href="/shop" className="hover:text-ink">All clothing</Link></li>
            <li><Link href="/shop?collection=afghan-heritage" className="hover:text-ink">Afghan Heritage</Link></li>
            <li><Link href="/stylist" className="hover:text-ink">Personal stylist</Link></li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="mb-3 font-medium">Help</p>
          <ul className="space-y-2 text-muted">
            <li>Shipping &amp; returns</li>
            <li>Size guide</li>
            <li>Prices in CAD</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
