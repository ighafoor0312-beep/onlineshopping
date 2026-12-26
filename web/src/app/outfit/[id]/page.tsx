import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PRODUCTS, getProduct } from "@/lib/catalog";
import { OutfitBuilder } from "./OutfitBuilder";

export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/outfit/[id]">): Promise<Metadata> {
  const { id } = await params;
  const p = getProduct(id);
  return { title: p ? `Outfit Builder: ${p.title}` : "Outfit Builder" };
}

export default async function Page({ params }: PageProps<"/outfit/[id]">) {
  const { id } = await params;
  if (!getProduct(id)) notFound();
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <OutfitBuilder anchorId={id} />
    </Suspense>
  );
}
