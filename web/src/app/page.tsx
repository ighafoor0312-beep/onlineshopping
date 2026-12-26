import Form from "next/form";
import Link from "next/link";
import { ForYou } from "@/components/ForYou";
import { ArrowIcon, SparkIcon } from "@/components/Icons";
import { OutfitStrip } from "@/components/OutfitStrip";
import { ProductArt } from "@/components/ProductArt";
import { ProductCard } from "@/components/ProductCard";
import { COLLECTIONS, PRODUCTS, formatPrice, getProduct, inStock, type Product } from "@/lib/catalog";
import { buildOutfits } from "@/lib/outfits";

const PROMPTS = ["Casual outfit for university", "Office look under $250", "Dinner outfit, something elegant", "Weekend in Toronto"];

export default function Home() {
  const hero = buildOutfits({ occasion: "university", styles: ["minimalist", "casual"], fits: ["relaxed"] }, 1)[0];
  const heroItems = hero.items.map((i) => getProduct(i.productId)!).filter(Boolean);
  const heroTotal = heroItems.reduce((n, p) => n + p.priceCents, 0);
  const newIn = PRODUCTS.filter((p) => p.isNew && inStock(p)).slice(0, 4);
  const weekend = buildOutfits({ occasion: "weekend", styles: ["casual"], weather: "mild" }, 1)[0];
  const office = buildOutfits({ occasion: "office", styles: ["smart-casual", "minimalist"] }, 1)[0];
  const heritage = PRODUCTS.filter((p) => p.collection === "afghan-heritage");
  const cover = (id: string): Product | undefined => PRODUCTS.find((p) => p.collection === id && inStock(p));

  return (
    <>
      {/* ——— Hero */}
      <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-10 md:grid-cols-12 md:px-8 md:pb-24 md:pt-16">
        <div className="animate-rise md:col-span-5">
          <p className="text-xs uppercase tracking-[0.24em] text-olive">Everyday essentials · New season</p>
          <h1 className="mt-5 font-serif text-5xl leading-[1.02] md:text-7xl">
            Less searching.
            <br />
            <em>Better outfits.</em>
          </h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-muted">
            Modern everyday clothing, with a personal stylist that builds complete outfits from what&rsquo;s actually in stock, explains why they work, and stays within your budget.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/stylist" className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm text-bg transition-opacity hover:opacity-90">
              <SparkIcon width={16} height={16} /> Meet your stylist
            </Link>
            <Link href="/shop" className="rounded-full border border-ink/20 px-6 py-3.5 text-sm transition-colors hover:border-ink">Shop new arrivals</Link>
          </div>
        </div>

        <div className="relative md:col-span-7">
          <div className="grid h-[440px] grid-cols-6 grid-rows-6 gap-3 bg-sand p-4 md:aspect-[7/6] md:h-auto md:gap-4 md:p-6">
            {heroItems[0] && <ProductArt product={heroItems[0]} size="lg" className="col-span-3 row-span-4 !aspect-auto h-full !bg-soft" />}
            {heroItems[1] && <ProductArt product={heroItems[1]} size="lg" className="col-span-3 row-span-6 !aspect-auto h-full !bg-bg" />}
            {heroItems[2] && <ProductArt product={heroItems[2]} className="col-span-2 row-span-2 !aspect-auto h-full !bg-bg" />}
            {heroItems[3] && <ProductArt product={heroItems[3]} className="col-span-1 row-span-2 !aspect-auto h-full !bg-soft" />}
          </div>
          <Link
            href={`/outfit/${heroItems[0]?.id}?items=${heroItems.map((p) => p.id).join(",")}`}
            className="absolute -bottom-6 left-4 right-4 flex items-center justify-between gap-4 border border-line bg-surface/95 px-5 py-4 shadow-sm backdrop-blur md:left-auto md:right-8 md:w-80"
          >
            <span>
              <span className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-olive"><SparkIcon width={13} height={13} /> Styled for university</span>
              <span className="mt-1 block text-sm">{heroItems.length} pieces · {formatPrice(heroTotal)} CAD</span>
            </span>
            <ArrowIcon width={18} height={18} />
          </Link>
        </div>
      </section>

      {/* ——— Stylist entry */}
      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-14 md:grid-cols-12 md:items-center md:px-8">
          <div className="md:col-span-5">
            <p className="text-xs uppercase tracking-[0.2em] text-olive">My Style</p>
            <h2 className="mt-3 font-display text-3xl font-semibold leading-tight">Tell the stylist where you&rsquo;re going.</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">You get three complete outfits made from real, in-stock pieces, priced in full. Swap any item, ask for something cheaper, or save the look.</p>
          </div>
          <Form action="/stylist" className="md:col-span-7">
            <label htmlFor="q" className="sr-only">Ask the stylist</label>
            <div className="flex items-center gap-2 rounded-full border border-line bg-bg p-1.5 pl-5 focus-within:border-ink/40">
              <SparkIcon width={18} height={18} className="shrink-0 text-olive" />
              <input id="q" name="q" placeholder="I need an outfit for university tomorrow…" className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-none placeholder:text-muted" />
              <button className="rounded-full bg-ink px-5 py-2.5 text-sm text-bg">Style me</button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {PROMPTS.map((p) => (
                <Link key={p} href={`/stylist?q=${encodeURIComponent(p)}`} className="rounded-full border border-line px-3.5 py-1.5 text-xs text-muted transition-colors hover:border-ink/30 hover:text-ink">
                  {p}
                </Link>
              ))}
            </div>
          </Form>
        </div>
      </section>

      {/* ——— New arrivals */}
      <section className="mx-auto max-w-7xl px-5 pt-20 md:px-8">
        <div className="mb-8 flex items-end justify-between">
          <h2 className="font-display text-2xl font-semibold">New arrivals</h2>
          <Link href="/shop" className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">View all</Link>
        </div>
        <div className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
          {newIn.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>

      {/* ——— Personalised */}
      <section className="mx-auto max-w-7xl px-5 pt-20 md:px-8">
        <ForYou />
      </section>

      {/* ——— Outfit inspiration */}
      <section className="mx-auto max-w-7xl px-5 pt-20 md:px-8">
        <h2 className="font-display text-2xl font-semibold">Outfit inspiration</h2>
        <p className="mt-1 text-sm text-muted">Complete looks, priced together.</p>
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <OutfitStrip name="The easy weekend" caption="Relaxed layers for a mild day" ids={weekend.items.map((i) => i.productId)} />
          <OutfitStrip name="Quiet office" caption="Polished, comfortable, all day" ids={office.items.map((i) => i.productId)} />
        </div>
      </section>

      {/* ——— Collections */}
      <section className="mx-auto max-w-7xl px-5 pt-20 md:px-8">
        <h2 className="font-display text-2xl font-semibold">Curated collections</h2>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-5">
          {COLLECTIONS.filter((c) => c.id !== "afghan-heritage").map((c, i) => {
            const p = cover(c.id);
            return (
              <Link key={c.id} href={`/shop?collection=${c.id}`} className="group">
                {p && <ProductArt product={p} view={i % 2} className="transition-opacity group-hover:opacity-90" />}
                <p className="mt-3 text-sm font-medium">{c.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{c.blurb}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ——— About */}
      <section id="about" className="mx-auto max-w-7xl scroll-mt-24 px-5 pt-24 md:px-8">
        <div className="grid gap-8 border-t border-line pt-12 md:grid-cols-12">
          <div className="md:col-span-4">
            <p className="text-xs uppercase tracking-[0.2em] text-olive">About us</p>
            <h2 className="mt-3 font-serif text-4xl leading-tight">Fewer, better pieces, <em>worn together.</em></h2>
          </div>
          <div className="grid gap-8 text-sm leading-relaxed text-muted sm:grid-cols-3 md:col-span-7 md:col-start-6">
            <div><p className="mb-2 font-medium text-ink">Outfits, not just products</p>Every piece is chosen to work with the rest of the collection, and the stylist shows you how.</div>
            <div><p className="mb-2 font-medium text-ink">Honest details</p>Fabric, measurements, fit notes and care for every piece, so you know what you&rsquo;re buying.</div>
            <div><p className="mb-2 font-medium text-ink">Rooted in craft</p>Alongside everyday clothing, a small Afghan Heritage collection celebrates traditional embroidery.</div>
          </div>
        </div>
      </section>

      {/* ——— Afghan Heritage */}
      <section className="mt-24 bg-heritage text-[#F1EDE3]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-16 md:grid-cols-12 md:px-8 md:py-24">
          <div className="md:col-span-5">
            <p className="text-xs uppercase tracking-[0.24em] text-[#C9A85C]">The Afghan Heritage collection</p>
            <h2 className="mt-5 font-serif text-4xl leading-tight md:text-5xl">Hand embroidery, <em>worn every day.</em></h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-[#F1EDE3]/75">
              A small edit of pieces that carry Afghan craft traditions, such as the fine counted-thread embroidery of Kandahar, set on quiet modern silhouettes. Each piece comes with the story of how it was made.
            </p>
            <Link href="/shop?collection=afghan-heritage" className="mt-8 inline-flex items-center gap-2 border-b border-[#C9A85C] pb-1 text-sm">
              Explore the collection <ArrowIcon width={16} height={16} />
            </Link>
          </div>
          <div className="grid grid-cols-3 gap-4 md:col-span-7">
            {heritage.map((p, i) => (
              <Link key={p.id} href={`/product/${p.id}`} className={i === 1 ? "translate-y-8" : ""}>
                <ProductArt product={p} view={i === 1 ? 1 : 0} className="!bg-[#D9D0BE]" />
                <p className="mt-3 text-xs">{p.title}</p>
                <p className="text-xs text-[#F1EDE3]/60">{inStock(p) ? formatPrice(p.priceCents) : "Sold out"}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
