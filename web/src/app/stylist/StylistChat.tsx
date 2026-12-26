"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { SendIcon, SparkIcon } from "@/components/Icons";
import { OutfitCard } from "@/components/OutfitCard";
import { useStore } from "@/lib/store";
import { isEmpty, summarise } from "@/lib/style-dna";
import type { StylistOutfit, StylistTurn } from "@/lib/stylist";

type Msg = { id: string; role: "user"; text: string } | { id: string; role: "stylist"; turn: StylistTurn } | { id: string; role: "error"; text: string };

const CONVO_KEY = "nura:stylist";
const STARTERS = [
  { t: "University tomorrow", q: "I need an outfit for university tomorrow. Something casual and comfortable." },
  { t: "Office, under $250", q: "An office outfit under $250" },
  { t: "Dinner with friends", q: "Something elegant for dinner with friends" },
  { t: "I own black trousers", q: "I already own black trousers. What can I wear with them?" },
  { t: "A weekend away", q: "Outfits for a weekend trip, relaxed and easy to pack" },
  { t: "A wedding", q: "A modest outfit for a wedding" },
];
const REFINE = ["Show another combination", "Change the shoes", "Make it more casual", "Use different colours", "Find something less expensive"];

export function StylistChat() {
  const { profile, ready } = useStore();
  const params = useSearchParams();
  const router = useRouter();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [city, setCity] = useState("");
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const sentQ = useRef(false);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CONVO_KEY) ?? "null");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- restore conversation from this device
      if (saved?.msgs) setMsgs(saved.msgs);
      if (saved?.city) setCity(saved.city);
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(CONVO_KEY, JSON.stringify({ msgs: msgs.slice(-30), city }));
  }, [msgs, city, loaded]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs.length, busy]);

  const send = useCallback(
    async (text: string) => {
      const message = text.trim();
      if (!message || busy) return;
      setInput("");
      const lastTurn = [...msgs].reverse().find((m): m is Extract<Msg, { role: "stylist" }> => m.role === "stylist")?.turn;
      setMsgs((m) => [...m, { id: crypto.randomUUID(), role: "user", text: message }]);
      setBusy(true);
      try {
        const res = await fetch("/api/stylist", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            message,
            profile,
            city: city || undefined,
            previous: lastTurn?.outfits.length
              ? { request: lastTurn.request, outfits: lastTurn.outfits.map((o) => ({ name: o.name, productIds: o.items.map((i) => i.productId) })) }
              : null,
          }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const turn: StylistTurn = await res.json();
        setMsgs((m) => [...m, { id: crypto.randomUUID(), role: "stylist", turn }]);
      } catch {
        setMsgs((m) => [...m, { id: crypto.randomUUID(), role: "error", text: "Something went wrong reaching the stylist. Please try again." }]);
      } finally {
        setBusy(false);
      }
    },
    [busy, msgs, profile, city],
  );

  // Arriving from the home page with ?q=
  useEffect(() => {
    const q = params.get("q");
    if (!q || sentQ.current || !loaded || !ready) return;
    sentQ.current = true;
    router.replace("/stylist", { scroll: false });
    send(q);
  }, [params, loaded, ready, send, router]);

  const updateOutfit = (msgId: string, idx: number, o: StylistOutfit) =>
    setMsgs((m) => m.map((x) => (x.id === msgId && x.role === "stylist" ? { ...x, turn: { ...x.turn, outfits: x.turn.outfits.map((y, i) => (i === idx ? o : y)) } } : x)));

  const lastStylistId = [...msgs].reverse().find((m) => m.role === "stylist")?.id;
  const sum = profile && !isEmpty(profile) ? summarise(profile) : null;

  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-5 md:grid-cols-12 md:px-8">
      {/* ——— Sidebar */}
      <aside className="order-2 space-y-6 pb-8 md:order-1 md:col-span-3 md:pt-10">
        <div className="border border-line bg-surface p-5">
          <p className="text-[11px] uppercase tracking-[0.18em] text-olive">Styling from</p>
          {sum ? (
            <>
              <p className="mt-2 font-serif text-2xl leading-tight">{sum.style}</p>
              <ul className="mt-3 space-y-1 text-xs text-muted">
                <li>{sum.palette} palette</li>
                <li>{sum.fit} fit</li>
                <li>{sum.occasions}</li>
              </ul>
              <Link href="/style-dna" className="mt-4 inline-block text-xs underline underline-offset-4">Edit Style DNA</Link>
            </>
          ) : (
            <>
              <p className="mt-2 text-sm">No Style DNA yet</p>
              <p className="mt-1 text-xs leading-relaxed text-muted">The stylist works without it, but suggestions are better with it. It takes about a minute.</p>
              <Link href="/style-dna" className="mt-4 inline-block text-xs underline underline-offset-4">Discover my style</Link>
            </>
          )}
        </div>
        <div className="border border-line bg-surface p-5">
          <label htmlFor="city" className="text-[11px] uppercase tracking-[0.18em] text-olive">Weather</label>
          <input
            id="city"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Your city, e.g. Toronto"
            className="mt-2 w-full border-b border-line bg-transparent py-1.5 text-sm outline-none placeholder:text-muted focus:border-ink"
          />
          <p className="mt-2 text-xs leading-relaxed text-muted">Optional. If you add a city, we use a live forecast from Open-Meteo. The stylist never guesses the weather.</p>
        </div>
        <div className="space-y-2 px-1 text-xs leading-relaxed text-muted">
          <p>Every suggestion is a real product that&rsquo;s in stock. Prices come straight from the catalogue.</p>
          {msgs.length ? (
            <button onClick={() => { setMsgs([]); localStorage.removeItem(CONVO_KEY); }} className="underline underline-offset-4 hover:text-ink">
              Delete this conversation
            </button>
          ) : null}
        </div>
      </aside>

      {/* ——— Conversation */}
      <section className="order-1 flex min-h-[calc(100dvh-4rem)] flex-col md:order-2 md:col-span-9 md:min-h-[calc(100dvh-4rem)]">
        <div className="flex-1 space-y-8 pb-6 pt-8 md:pt-10" aria-live="polite">
          {msgs.length === 0 && !busy ? (
            <div className="animate-rise py-6 md:py-12">
              <p className="flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-olive"><SparkIcon width={14} height={14} /> Your personal stylist</p>
              <h1 className="mt-4 font-serif text-5xl leading-none md:text-6xl">What are we <em>dressing for?</em></h1>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted">
                Tell me the occasion, a budget, or something you already own. I&rsquo;ll put together three complete outfits from pieces that are in stock now.
              </p>
              <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
                {STARTERS.map((s) => (
                  <button key={s.t} onClick={() => send(s.q)} className="border border-line bg-surface px-4 py-4 text-left transition-colors hover:border-ink/30">
                    <span className="block text-sm font-medium">{s.t}</span>
                    <span className="mt-1 block text-xs leading-snug text-muted">{s.q}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {msgs.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="flex justify-end">
                <p className="max-w-[80%] rounded-2xl rounded-br-sm bg-ink px-4 py-3 text-sm text-bg">{m.text}</p>
              </div>
            ) : m.role === "error" ? (
              <p key={m.id} className="text-sm text-red-700 dark:text-red-300">{m.text}</p>
            ) : (
              <div key={m.id} className="space-y-4">
                <div className="flex gap-3">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-olive text-white"><SparkIcon width={14} height={14} /></span>
                  <div className="space-y-2 pt-1">
                    <p className="text-[15px] leading-relaxed">{m.turn.message}</p>
                    {m.turn.notes.map((n) => <p key={n} className="border-l-2 border-taupe pl-3 text-sm text-muted">{n}</p>)}
                  </div>
                </div>
                <div className="space-y-4 md:pl-10">
                  {m.turn.outfits.map((o, i) => (
                    <OutfitCard key={`${m.id}-${i}`} outfit={o} index={i} onChange={(no) => updateOutfit(m.id, i, no)} />
                  ))}
                </div>
                {m.id === lastStylistId && m.turn.outfits.length && !busy ? (
                  <div className="flex flex-wrap gap-2 md:pl-10">
                    {REFINE.map((r) => (
                      <button key={r} onClick={() => send(r)} className="rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs transition-colors hover:border-ink/30">{r}</button>
                    ))}
                  </div>
                ) : null}
              </div>
            ),
          )}

          {busy ? (
            <div className="flex items-center gap-3" role="status">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-olive text-white"><SparkIcon width={14} height={14} /></span>
              <span className="flex gap-1">
                {[0, 1, 2].map((i) => <span key={i} className="h-1.5 w-1.5 animate-pulse rounded-full bg-muted" style={{ animationDelay: `${i * 150}ms` }} />)}
              </span>
              <span className="sr-only">The stylist is putting outfits together</span>
            </div>
          ) : null}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); send(input); }}
          className="sticky bottom-20 z-10 -mx-1 bg-bg/95 px-1 pb-4 pt-2 backdrop-blur md:bottom-0 md:pb-6"
        >
          <div className="flex items-center gap-2 rounded-full border border-line bg-surface p-1.5 pl-5 shadow-sm focus-within:border-ink/40">
            <label htmlFor="msg" className="sr-only">Message the stylist</label>
            <input
              id="msg"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={msgs.length ? "Refine it: “cheaper”, “change the bag”, “for dinner instead”…" : "Where are you going? Any budget?"}
              className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none placeholder:text-muted"
              maxLength={500}
            />
            <button disabled={!input.trim() || busy} aria-label="Send" className="grid h-9 w-9 place-items-center rounded-full bg-ink text-bg disabled:opacity-30">
              <SendIcon width={16} height={16} />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
