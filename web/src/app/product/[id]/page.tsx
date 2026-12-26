import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SparkIcon } from "@/components/Icons";
import { ProductArt } from "@/components/ProductArt";
import { ProductCard } from "@/components/ProductCard";
import { CATEGORY_LABEL, COLLECTIONS, PRODUCTS, formatPrice, getProduct, inStock, slotOf } from "@/lib/catalog";
import { alternativesFor, buildOutfits } from "@/lib/outfits";
import { BuyBox, Gallery } from "./ProductClient";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/product/[id]">): Promise<Metadata> {
  const { id } = await params;
  const p = getProduct(id);
  return p ? { title: `${p.title} in ${p.colour}`, description: p.description } : {};
}

export default async function ProductPage({ params }: PageProps<"/product/[id]">) {
  const { id } = await params;
  const p = getProduct(id);
  if (!p) notFound();

  const available = inStock(p);
  const outfit = available ? buildOutfits({ anchorId: p.id }, 1)[0] : undefined;
  const companions = outfit?.items.filter((i) => i.productId !== p.id).map((i) => getProduct(i.productId)!) ?? [];
  const companionTotal = companions.reduce((n, c) => n + c.priceCents, 0) + p.priceCents;
  const similar = alternativesFor([], slotOf(p), { styles: p.styles }, 8).filter((x) => x.id !== p.id).slice(0, 4);
  const collection = COLLECTIONS.find((c) => c.id === p.collection)!;
  const heritage = p.collection === "afghan-heritage";

  return (
    <div className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-12">
      <nav className="text-xs text-muted" aria-label="Breadcrumb">
        <Link href="/shop" className="hover:text-ink">Shop</Link> <span className="mx-1.5">/</span>
        <Link href={`/shop?category=${p.category}`} className="hover:text-ink">{CATEGORY_LABEL[p.category]}</Link> <span className="mx-1.5">/</span>
        <span className="text-ink">{p.title}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <Gallery product={p} />
        </div>

        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <Link href={`/shop?collection=${p.collection}`} className={`text-xs uppercase tracking-[0.2em] ${heritage ? "text-[#9A7B35]" : "text-olive"}`}>{collection.title}</Link>
            <h1 className="mt-3 font-display text-3xl font-semibold leading-tight">{p.title}</h1>
            <p className="mt-2 text-xl tabular-nums">{formatPrice(p.priceCents)} <span className="text-xs text-muted">CAD</span></p>
            <p className="mt-5 text-sm leading-relaxed text-muted">{p.description}</p>

            <BuyBox product={p} />

            <div className="mt-8 divide-y divide-line border-y border-line text-sm">
              <Detail title="Fabric & care" open>
                <p>{p.material}</p>
                <ul className="mt-2 list-inside list-disc text-muted">{p.care.map((c) => <li key={c}>{c}</li>)}</ul>
              </Detail>
              <Detail title="Size & fit">
                <p>{p.fitNote}</p>
                {p.measurements?.length ? (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="text-muted">
                          <th className="py-1.5 pr-3 font-normal">Garment</th>
                          {Object.keys(p.measurements[0].values).map((s) => <th key={s} className="px-2 py-1.5 text-center font-normal">{s}</th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {p.measurements.map((m) => (
                          <tr key={m.label} className="border-t border-line">
                            <td className="py-1.5 pr-3">{m.label}</td>
                            {Object.values(m.values).map((v, i) => <td key={i} className="px-2 py-1.5 text-center tabular-nums">{v}</td>)}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className="mt-2 text-xs text-muted">Measured flat across the garment.</p>
                  </div>
                ) : null}
              </Detail>
              <Detail title="Shipping & returns">
                <p className="text-muted">Shipping options and costs are shown at checkout. Return policy: <em>to be confirmed before launch</em>.</p>
              </Detail>
            </div>

            <Link
              href={`/stylist?q=${encodeURIComponent(`How should I style the ${p.title.toLowerCase()}?`)}`}
              className="mt-6 flex items-center justify-between gap-3 border border-line bg-surface px-5 py-4 transition-colors hover:border-ink/30"
            >
              <span className="flex items-center gap-3">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-olive text-white"><SparkIcon width={15} height={15} /></span>
                <span>
                  <span className="block text-sm font-medium">Ask the stylist</span>
                  <span className="block text-xs text-muted">Three ways to wear this, priced in full</span>
                </span>
              </span>
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </div>

      {p.story ? (
        <section className="mt-20 grid gap-10 bg-heritage px-6 py-14 text-[#F1EDE3] md:grid-cols-12 md:px-12">
          <div className="md:col-span-4">
            <p className="text-xs uppercase tracking-[0.24em] text-[#C9A85C]">The story</p>
            <h2 className="mt-4 font-serif text-4xl leading-tight"><em>{p.story.inspiration}</em></h2>
          </div>
          <div className="space-y-6 text-sm leading-relaxed text-[#F1EDE3]/80 md:col-span-7 md:col-start-6">
            <div>
              <p className="mb-1 text-xs uppercase tracking-[0.18em] text-[#F1EDE3]">Craftsmanship</p>
              <p>{p.story.craft}</p>
            </div>
            <div>
              <p className="mb-1 text-xs uppercase tracking-[0.18em] text-[#F1EDE3]">Made by</p>
              <p>{p.story.maker}</p>
            </div>
          </div>
        </section>
      ) : null}

      {companions.length ? (
        <section className="mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold">Complete the outfit</h2>
              <p className="mt-1 text-sm text-muted">Chosen to match this piece&rsquo;s colour, style and occasions. Full outfit: {formatPrice(companionTotal)} CAD.</p>
            </div>
            <Link href={`/outfit/${p.id}?items=${[p.id, ...companions.map((c) => c.id)].join(",")}`} className="rounded-full bg-ink px-5 py-2.5 text-sm text-bg">Open in Outfit Builder</Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {companions.slice(0, 4).map((c) => {
              const reason = outfit!.items.find((i) => i.productId === c.id)?.reason;
              return <ProductCard key={c.id} product={c} reason={reason} />;
            })}
          </div>
        </section>
      ) : null}

      {similar.length ? (
        <section className="mt-20">
          <h2 className="font-display text-2xl font-semibold">Similar pieces</h2>
          <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-6">
            {similar.map((s) => <ProductCard key={s.id} product={s} />)}
          </div>
        </section>
      ) : null}

      <section className="mt-20 border-t border-line pt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold">Reviews</h2>
          <p className="text-sm text-muted">Only verified buyers can leave reviews</p>
        </div>
        <div className="mt-6 flex items-center gap-6 border border-dashed border-line px-6 py-8">
          <ProductArt product={p} size="sm" className="hidden w-16 sm:block" />
          <p className="text-sm text-muted">No reviews yet. Reviews from customers who bought this piece will appear here.</p>
        </div>
      </section>
    </div>
  );
}

function Detail({ title, children, open }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="group py-4" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
        {title}
        <span className="text-muted transition-transform group-open:rotate-45" aria-hidden>+</span>
      </summary>
      <div className="mt-3 leading-relaxed">{children}</div>
    </details>
  );
}
