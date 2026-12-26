import type { Metadata } from "next";
import { Suspense } from "react";
import { StylistChat } from "./StylistChat";

export const metadata: Metadata = { title: "My Style — Personal stylist" };

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <StylistChat />
    </Suspense>
  );
}
