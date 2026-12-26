import type { Metadata } from "next";
import { Suspense } from "react";
import { ShopGrid } from "./ShopGrid";

export const metadata: Metadata = { title: "Shop" };

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <ShopGrid />
    </Suspense>
  );
}
