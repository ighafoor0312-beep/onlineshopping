import { validateCart, type CartLineInput } from "@/lib/cart";

// Server-side source of truth for the bag: catalogue prices, real stock, clamped quantities.
// Checkout must call this (and reserve inventory in the database) before taking payment.
export async function POST(request: Request) {
  let body: { lines?: CartLineInput[] };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!Array.isArray(body?.lines) || body.lines.length > 100) {
    return Response.json({ error: "lines must be an array of at most 100 items" }, { status: 400 });
  }
  return Response.json(validateCart(body.lines));
}
