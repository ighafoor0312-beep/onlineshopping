import { validateCart, type CartLineInput } from "./cart";
import { stylistTurn, type StylistInput, type StylistTurn } from "./stylist";

// On the static GitHub Pages build there is no server, so the same grounded logic runs
// in the browser. On a server deployment, the API routes are the source of truth.
const STATIC = process.env.NEXT_PUBLIC_STATIC === "1";

export async function askStylist(input: StylistInput): Promise<StylistTurn> {
  if (STATIC) return stylistTurn(input);
  const res = await fetch("/api/stylist", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) });
  if (!res.ok) throw new Error(`Stylist request failed: ${res.status}`);
  return res.json();
}

export async function checkCart(lines: CartLineInput[], signal?: AbortSignal): Promise<ReturnType<typeof validateCart> | null> {
  if (STATIC) return validateCart(lines);
  const res = await fetch("/api/cart/validate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lines }), signal });
  return res.ok ? res.json() : null;
}

export const withBasePath = (path: string) => `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
