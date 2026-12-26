import { stylistTurn, type StylistInput } from "@/lib/stylist";
import { applyExplanation, llmEnabled, llmExplain, llmIntent } from "@/lib/stylist-llm";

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
  if (!llmEnabled()) return Response.json(await stylistTurn(body));

  // 1. Claude reads the message. If it can't, the built-in rules do.
  const read = await llmIntent(body);
  if (!read.intent) console.warn(`[stylist] Claude couldn't read the message (${read.reason}); using the built-in rules.`);

  // 2. The engine picks the outfits from the catalogue and validates every item.
  let turn = await stylistTurn(body, { intent: read.intent });

  // 3. Claude explains the validated outfits. If it can't, the rule-written text stays.
  if (process.env.STYLIST_LLM_EXPLAIN?.toLowerCase() !== "off") {
    const written = await llmExplain(body, turn);
    if (written.explanation) turn = { ...applyExplanation(turn, written.explanation), writtenBy: "claude" };
    else if (turn.outfits.length) console.warn(`[stylist] Claude couldn't write the explanation (${written.reason}); keeping the rule-written text.`);
  }
  return Response.json(turn);
}
