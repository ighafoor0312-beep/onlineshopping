import type { Metadata } from "next";
import { SavedView } from "./SavedView";

export const metadata: Metadata = { title: "Saved" };

export default function Page() {
  return <SavedView />;
}
