"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * The project address box: as the visitor types, full addresses are suggested and one tap fills
 * the whole line (street, town, state, ZIP). Suggestions come from Google Places when a key is
 * set (NEXT_PUBLIC_GOOGLE_MAPS_API_KEY, limited to this site's domain in Google Cloud), else
 * from Photon, the free OpenStreetMap geocoder. Both are biased to Connecticut, US only. The
 * box still works as a plain text field when a suggestion service is slow or down.
 */
const GOOGLE_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";
const CENTER = { latitude: 41.5, longitude: -72.9 }; // central Connecticut
const RADIUS_M = 160_000;
const BBOX = "-73.75,40.95,-71.75,42.1"; // Connecticut and its edges, for the free geocoder

type Suggestion = { id: string; text: string };

async function fromGoogle(input: string, session: string, signal: AbortSignal): Promise<Suggestion[]> {
  const res = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
    method: "POST",
    signal,
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": GOOGLE_KEY },
    body: JSON.stringify({ input, sessionToken: session, includedRegionCodes: ["us"], includedPrimaryTypes: ["street_address", "premise", "subpremise", "route"], locationBias: { circle: { center: CENTER, radius: RADIUS_M } } }),
  });
  if (!res.ok) throw new Error(String(res.status));
  const json = (await res.json()) as { suggestions?: { placePrediction?: { placeId?: string; text?: { text?: string } } }[] };
  return (json.suggestions || []).flatMap((s) => (s.placePrediction?.text?.text ? [{ id: s.placePrediction.placeId || s.placePrediction.text.text, text: s.placePrediction.text.text.replace(/, USA$/, "") }] : []));
}

async function fromPhoton(input: string, signal: AbortSignal): Promise<Suggestion[]> {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(input)}&limit=6&lang=en&lat=${CENTER.latitude}&lon=${CENTER.longitude}&bbox=${BBOX}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(String(res.status));
  const json = (await res.json()) as { features?: { properties: Record<string, string | undefined> }[] };
  const seen = new Set<string>();
  return (json.features || [])
    .map((f) => f.properties)
    .filter((p) => (p.countrycode || "").toUpperCase() === "US" && (p.housenumber || p.street || p.name))
    .map((p) => {
      const street = [p.housenumber, p.street || (p.housenumber ? "" : p.name)].filter(Boolean).join(" ");
      const town = p.city || p.town || p.village || p.county || "";
      const text = [street, town, [p.state ? stateCode(p.state) : "", p.postcode].filter(Boolean).join(" ")].filter(Boolean).join(", ");
      return { id: text, text };
    })
    .filter((s) => s.text && !seen.has(s.text) && seen.add(s.text));
}

const STATES: Record<string, string> = { Connecticut: "CT", "New York": "NY", Massachusetts: "MA", "Rhode Island": "RI", "New Jersey": "NJ", Vermont: "VT", "New Hampshire": "NH" };
const stateCode = (s: string) => STATES[s] || s;

export function AddressField({ id, name, required, placeholder, className, dark }: { id: string; name: string; required?: boolean; placeholder?: string; className: string; dark?: boolean }) {
  const listId = useId();
  const [value, setValue] = useState("");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const session = useRef("");
  const picked = useRef("");
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const q = value.trim();
    if (q.length < 4 || q === picked.current) { setItems([]); return; }
    const ctl = new AbortController();
    const t = setTimeout(async () => {
      try {
        if (!session.current) session.current = crypto.randomUUID();
        const list = GOOGLE_KEY ? await fromGoogle(q, session.current, ctl.signal) : await fromPhoton(q, ctl.signal);
        if (!ctl.signal.aborted) { setItems(list.slice(0, 6)); setOpen(list.length > 0 && document.activeElement?.id === id); setActive(-1); }
      } catch { /* the box stays a plain text field */ }
    }, 260);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [value, id]);

  useEffect(() => {
    const away = (e: PointerEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, []);

  const choose = (s: Suggestion) => { picked.current = s.text; setValue(s.text); setItems([]); setOpen(false); session.current = ""; };
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || !items.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => (a + 1) % items.length); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => (a - 1 + items.length) % items.length); }
    else if (e.key === "Enter" && active >= 0) { e.preventDefault(); choose(items[active]); }
    else if (e.key === "Escape") setOpen(false);
  };

  return (
    <div ref={wrap} className="relative">
      <input
        id={id}
        name={name}
        type="text"
        required={required}
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => items.length && setOpen(true)}
        onKeyDown={onKey}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        className={className}
      />
      {open && items.length > 0 && (
        <ul id={listId} role="listbox" className={`absolute left-0 right-0 top-full z-20 mt-1 overflow-hidden rounded-xl py-1 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.45)] ring-1 ${dark ? "!bg-[#1b211d] !text-[#ffffff] ring-white/15" : "!bg-[#ffffff] !text-[#1a1f1c] ring-black/10"}`}>
          {items.map((s, i) => (
            <li key={s.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => choose(s)} onMouseEnter={() => setActive(i)} className={`flex w-full items-start gap-3 px-4 py-2.5 text-left text-[14.5px] leading-snug ${i === active ? (dark ? "!bg-[#ffffff]/10" : "!bg-[#eef1ec]") : ""}`}>
                <svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-lime-ink" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></svg>
                <span>{s.text}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
