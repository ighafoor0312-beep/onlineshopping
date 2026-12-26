import { stylistTurn, type StylistInput } from "@/lib/stylist";

export async function POST(request: Request) {
  let body: StylistInput;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (typeof body?.message !== "string" || !body.message.trim()) {
    return Response.json({ error: "message is required" }, { status: 400 });
  }
  return Response.json(await stylistTurn(body));
}
