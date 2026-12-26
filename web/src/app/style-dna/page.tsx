import type { Metadata } from "next";
import { StyleDnaFlow } from "./StyleDnaFlow";

export const metadata: Metadata = { title: "Style DNA" };

export default function Page() {
  return <StyleDnaFlow />;
}
