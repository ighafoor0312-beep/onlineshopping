"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowIcon, CheckIcon, SparkIcon } from "@/components/Icons";
import { useStore } from "@/lib/store";
import {
  BUDGET_OPTIONS, COLOUR_OPTIONS, FIT_OPTIONS, OCCASION_OPTIONS, STYLE_OPTIONS,
  emptyProfile, isEmpty, summarise, type StyleProfile,
} from "@/lib/style-dna";

const STEPS = [
  { key: "styles", title: "Which styles feel like you?", hint: "Choose as many as you like." },
  { key: "colours", title: "Which colours do you reach for?", hint: "We'll lean towards these when we style you." },
  { key: "occasions", title: "What are you usually dressing for?", hint: "This shapes which outfits we suggest first." },
  { key: "fits", title: "How do you like clothes to fit?", hint: "This is about how you like clothes to feel, not your body shape." },
  { key: "budget", title: "What do you usually spend on a piece?", hint: "We'll favour this range. You can set a different budget for any outfit." },
] as const;

export function StyleDnaFlow() {
  const { profile, setProfile, ready } = useStore();
  const [draft, setDraft] = useState<StyleProfile>(emptyProfile());
  const [step, setStep] = useState(0);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!ready) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load saved profile once the store hydrates
    if (profile) { setDraft(profile); setStep(STEPS.length); }
  }, [ready]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggle = <K extends "styles" | "colours" | "occasions" | "fits">(key: K, v: StyleProfile[K][number]) =>
    setDraft((d) => {
      const list = d[key] as string[];
      return { ...d, [key]: list.includes(v) ? list.filter((x) => x !== v) : [...list, v] };
    });

  const finish = () => { setProfile(draft); setEditing(false); setStep(STEPS.length); };
  const next = () => (editing || step === STEPS.length - 1 ? finish() : setStep(step + 1));

  if (step === STEPS.length) return <Result draft={draft} onEdit={(i) => { setEditing(true); setStep(i); }} onReset={() => { setProfile(null); setDraft(emptyProfile()); setStep(0); }} />;

  const s = STEPS[step];
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 md:py-16">
      <div className="flex items-center justify-between text-xs text-muted">
        <span className="flex items-center gap-1.5 uppercase tracking-[0.2em] text-olive"><SparkIcon width={14} height={14} /> Style DNA</span>
        <Link href="/" className="underline-offset-4 hover:text-ink hover:underline">Skip for now</Link>
      </div>
      <div className="mt-5 flex gap-1.5" aria-hidden>
        {STEPS.map((_, i) => (
          <span key={i} className={`h-0.5 flex-1 transition-colors duration-300 ${i <= step ? "bg-ink" : "bg-line"}`} />
        ))}
      </div>
      <p className="mt-10 text-sm text-muted">Step {step + 1} of {STEPS.length}</p>
      <h1 key={s.key} className="animate-rise mt-2 font-display text-3xl font-semibold leading-tight md:text-4xl">{s.title}</h1>
      <p className="mt-3 text-sm text-muted">{s.hint}</p>

      <div key={`opts-${s.key}`} className="animate-rise mt-10">
        {s.key === "styles" && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {STYLE_OPTIONS.map((o) => (
              <Choice key={o.id} selected={draft.styles.includes(o.id)} onClick={() => toggle("styles", o.id)} label={o.label} hint={o.hint} />
            ))}
          </div>
        )}
        {s.key === "colours" && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {COLOUR_OPTIONS.map((o) => (
              <Choice key={o.id} selected={draft.colours.includes(o.id)} onClick={() => toggle("colours", o.id)} label={o.label}
                swatch={o.id === "pastels" ? "linear-gradient(135deg,#C9D3BC,#E8CFCB 50%,#CBD3E3)" : o.id === "other" ? "linear-gradient(135deg,#6B2A31,#2F4A3E 50%,#2D3B55)" : o.swatch} />
            ))}
          </div>
        )}
        {s.key === "occasions" && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {OCCASION_OPTIONS.map((o) => (
              <Choice key={o.id} selected={draft.occasions.includes(o.id)} onClick={() => toggle("occasions", o.id)} label={o.label} />
            ))}
          </div>
        )}
        {s.key === "fits" && (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {FIT_OPTIONS.map((o) => (
              <Choice key={o.id} selected={draft.fits.includes(o.id)} onClick={() => toggle("fits", o.id)} label={o.label} hint={o.hint} />
            ))}
          </div>
        )}
        {s.key === "budget" && (
          <div role="radiogroup" className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {BUDGET_OPTIONS.map((o) => (
              <Choice key={o.id} radio selected={draft.budget === o.id} onClick={() => setDraft((d) => ({ ...d, budget: o.id }))} label={o.label} hint={o.hint} />
            ))}
          </div>
        )}
      </div>

      <div className="mt-12 flex items-center justify-between border-t border-line pt-6">
        <button onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0} className="text-sm text-muted hover:text-ink disabled:invisible">Back</button>
        <div className="flex items-center gap-5">
          {editing ? null : <button onClick={next} className="text-sm text-muted underline-offset-4 hover:text-ink hover:underline">Skip question</button>}
          <button onClick={next} className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-sm text-bg">
            {editing ? "Save" : step === STEPS.length - 1 ? "See my Style DNA" : "Continue"} <ArrowIcon width={16} height={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

function Choice({ selected, onClick, label, hint, swatch, radio }: { selected: boolean; onClick: () => void; label: string; hint?: string; swatch?: string; radio?: boolean }) {
  return (
    <button
      type="button"
      role={radio ? "radio" : "checkbox"}
      aria-checked={selected}
      onClick={onClick}
      className={`relative flex min-h-20 flex-col items-start justify-center gap-1 border px-4 py-4 text-left transition-colors ${selected ? "border-ink bg-surface" : "border-line bg-transparent hover:border-ink/30"}`}
    >
      {swatch ? <span className="mb-2 h-7 w-7 rounded-full border border-black/10" style={{ background: swatch }} /> : null}
      <span className="text-sm font-medium">{label}</span>
      {hint ? <span className="text-xs text-muted">{hint}</span> : null}
      <span className={`absolute right-3 top-3 grid h-5 w-5 place-items-center rounded-full transition-colors ${selected ? "bg-ink text-bg" : "border border-line"}`}>
        {selected ? <CheckIcon width={12} height={12} /> : null}
      </span>
    </button>
  );
}

function Result({ draft, onEdit, onReset }: { draft: StyleProfile; onEdit: (step: number) => void; onReset: () => void }) {
  const sum = summarise(draft);
  const rows: [string, string, number][] = [
    ["Style", sum.style, 0],
    ["Palette", sum.palette, 1],
    ["Occasions", sum.occasions, 2],
    ["Fit", sum.fit, 3],
    ["Budget", sum.budget, 4],
  ];
  const swatches = COLOUR_OPTIONS.filter((c) => draft.colours.includes(c.id));
  return (
    <div className="mx-auto max-w-5xl px-5 py-10 md:py-16">
      <div className="grid gap-10 md:grid-cols-12">
        <div className="animate-rise md:col-span-7">
          <p className="flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-olive"><SparkIcon width={14} height={14} /> Your Style DNA</p>
          <h1 className="mt-4 font-serif text-5xl leading-none md:text-6xl">{isEmpty(draft) ? <em>Still exploring</em> : <>{sum.style}</>}</h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
            {isEmpty(draft)
              ? "You skipped every question, which is fine. The stylist will learn from what you ask for, and you can come back here any time."
              : `You value ${sum.preferences.toLowerCase()}. The stylist will start from this profile every time, and you can override it in any conversation.`}
          </p>
          {swatches.length ? (
            <div className="mt-6 flex -space-x-2">
              {swatches.map((c) => <span key={c.id} title={c.label} className="h-9 w-9 rounded-full border-2 border-bg" style={{ background: c.swatch }} />)}
            </div>
          ) : null}
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/stylist" className="inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm text-bg"><SparkIcon width={16} height={16} /> Style me now</Link>
            <Link href="/" className="rounded-full border border-ink/20 px-6 py-3.5 text-sm hover:border-ink">See my picks</Link>
          </div>
        </div>
        <div className="md:col-span-5">
          <dl className="divide-y divide-line border-y border-line">
            {rows.map(([k, v, i]) => (
              <div key={k} className="flex items-start justify-between gap-4 py-4">
                <div>
                  <dt className="text-xs uppercase tracking-[0.16em] text-muted">{k}</dt>
                  <dd className="mt-1 text-sm">{v}</dd>
                </div>
                <button onClick={() => onEdit(i)} className="text-xs text-muted underline underline-offset-4 hover:text-ink">Edit</button>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-xs leading-relaxed text-muted">
            Your profile stays on this device for now. We never infer sensitive traits or judge body shape, and no photos are needed.{" "}
            <button onClick={onReset} className="underline underline-offset-4 hover:text-ink">Delete my Style DNA</button>
          </p>
        </div>
      </div>
    </div>
  );
}
