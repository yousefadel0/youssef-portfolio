"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Plate } from "./art";
import { AnimatedNumber, Bump, ease, flyTo, Press, Screen, Sheet, spring, Stagger, StaggerItem, useToast } from "./kit";
import { categories, dishes, restaurant, tagLabel, type Dish, type Lang } from "./sufra-data";
import { useStored } from "./use-stored";

const C = { saffron: "#F2B33D", tahini: "#F6EBD9", molokhia: "#2F5D3A", tomato: "#C2331F", coffee: "#2A160C", mute: "#6A4A35", card: "#FFFDF8" };
const display = { fontFamily: "var(--font-reem-kufi, var(--font-alexandria)), var(--font-plex-arabic), system-ui, sans-serif" };
const body = { fontFamily: "var(--font-plex-arabic, var(--font-alexandria)), system-ui, sans-serif" };
const line = "rgb(42 22 12 / 0.2)";

type Line = { key: string; id: string; size?: string; extras: string[]; qty: number; note: string };

const ui = {
  en: {
    table: "Table 7",
    add: "Add",
    soldOut: "Sold out",
    size: "Size",
    extras: "Extras",
    note: "Note for the kitchen",
    notePh: "No onions, extra crispy…",
    addToOrder: "Add to order",
    order: "Your order",
    items: (n: number) => `${n} item${n === 1 ? "" : "s"}`,
    view: "View order",
    empty: "Nothing here yet. Pick something good.",
    dineIn: "Dine-in",
    delivery: "Delivery",
    address: "Address",
    addressPh: "Street, building, floor",
    subtotal: "Subtotal",
    deliveryFee: "Delivery",
    total: "Total",
    send: "Send order on WhatsApp",
    sent: "This opens WhatsApp with the order already written. In a real build it goes to the restaurant's number.",
    close: "Close",
    special: "Today's dish",
    currency: "EGP",
    search: "Search the menu",
    noResults: (q: string) => `No dishes match “${q}”.`,
    added: (n: string, q: number) => `${n} ×${q} added`,
    scanning: "Reading the table's QR code…",
    skip: "Tap to skip",
    sentTitle: "Order sent",
    orderNo: "Order",
    steps: ["Sent on WhatsApp", "Kitchen received it", "Being prepared"],
    simulated: "Demo: in a real build each step updates when the restaurant replies.",
    newOrder: "Start a new order",
  },
  ar: {
    table: "ترابيزة ٧",
    add: "أضف",
    soldOut: "خلصان",
    size: "الحجم",
    extras: "إضافات",
    note: "ملاحظة للمطبخ",
    notePh: "من غير بصل، مقرمش زيادة…",
    addToOrder: "أضف للأوردر",
    order: "أوردرك",
    items: (n: number) => `${n} ${n === 1 ? "صنف" : "أصناف"}`,
    view: "شوف الأوردر",
    empty: "لسه مفيش حاجة. اختار حاجة حلوة.",
    dineIn: "في المطعم",
    delivery: "توصيل",
    address: "العنوان",
    addressPh: "الشارع، العمارة، الدور",
    subtotal: "المجموع",
    deliveryFee: "التوصيل",
    total: "الإجمالي",
    send: "ابعت الأوردر على واتساب",
    sent: "ده بيفتح واتساب والأوردر مكتوب جاهز. في المشروع الحقيقي بيروح على رقم المطعم.",
    close: "اقفل",
    special: "طبق النهارده",
    currency: "ج.م",
    search: "دوّر في المنيو",
    noResults: (q: string) => `مفيش أصناف بالاسم ده «${q}».`,
    added: (n: string, q: number) => `${n} ×${q} اتضاف`,
    scanning: "بنقرا كود الترابيزة…",
    skip: "دوس للتخطي",
    sentTitle: "الأوردر اتبعت",
    orderNo: "أوردر",
    steps: ["اتبعت على واتساب", "المطبخ استلمه", "بيتحضّر"],
    simulated: "ديمو: في المشروع الحقيقي كل خطوة بتتحدث لما المطعم يرد.",
    newOrder: "ابدأ أوردر جديد",
  },
};

const unitPrice = (d: Dish, size: string | undefined, extras: string[]) =>
  d.price + (d.sizes?.find((s) => s.id === size)?.add ?? 0) + extras.reduce((s, id) => s + (d.extras?.find((x) => x.id === id)?.add ?? 0), 0);

const lineKey = (id: string, size: string | undefined, extras: string[], note: string) => `${id}|${size ?? ""}|${[...extras].sort().join(",")}|${note}`;

/** First screen of a visit: the phone "reads" the table's QR code, then the menu slides in. Once per session. */
const ScanIntro = ({ t, onDone }: { t: (typeof ui)["en"]; onDone: () => void }) => {
  useEffect(() => {
    const id = window.setTimeout(onDone, 1900);
    return () => window.clearTimeout(id);
  }, [onDone]);

  return (
    <motion.button
      type="button"
      onClick={onDone}
      aria-label={t.skip}
      className="fixed inset-x-0 bottom-0 top-[var(--demo-top,0px)] z-[60] flex flex-col items-center justify-center gap-6"
      style={{ background: C.coffee, color: C.saffron }}
      exit={{ y: "-100%", transition: { duration: 0.6, ease } }}
    >
      <div className="relative size-44">
        {/* QR-ish grid */}
        <motion.div className="absolute inset-5 grid grid-cols-5 gap-1.5" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.4 }}>
          {Array.from({ length: 25 }, (_, i) => (
            <span key={i} className="rounded-[3px]" style={{ background: [0, 2, 4, 6, 8, 11, 12, 14, 17, 18, 20, 22, 24].includes(i) ? C.saffron : "rgb(242 179 61 / 0.18)" }} />
          ))}
        </motion.div>
        {/* frame corners */}
        {["top-0 start-0 border-t-4 border-s-4", "top-0 end-0 border-t-4 border-e-4", "bottom-0 start-0 border-b-4 border-s-4", "bottom-0 end-0 border-b-4 border-e-4"].map((c) => (
          <span key={c} className={cn("absolute size-8 rounded-[6px]", c)} style={{ borderColor: C.saffron }} />
        ))}
        {/* scan line */}
        <motion.span
          className="absolute inset-x-2 h-0.5 rounded-full"
          style={{ background: C.saffron, boxShadow: `0 0 18px 4px ${C.saffron}` }}
          initial={{ top: "8%" }}
          animate={{ top: ["8%", "92%", "8%"] }}
          transition={{ duration: 1.4, ease: "easeInOut" }}
        />
      </div>
      <motion.div className="text-center" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <p className="text-[1.6rem] font-bold" style={display}>
          {t.table}
        </p>
        <p className="mt-1 text-[0.9rem]" style={{ color: "rgb(242 179 61 / 0.75)" }}>
          {t.scanning}
        </p>
      </motion.div>
      <span className="absolute bottom-6 text-[0.75rem]" style={{ color: "rgb(242 179 61 / 0.55)" }}>
        {t.skip}
      </span>
    </motion.button>
  );
};

/** Order handed to WhatsApp: a check that draws itself, the ticket number and a simulated kitchen timeline. */
const SentView = ({ t, orderNo, total, onNew }: { t: (typeof ui)["en"]; orderNo: string; total: string; onNew: () => void }) => {
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const a = window.setTimeout(() => setStage(1), 1400);
    const b = window.setTimeout(() => setStage(2), 3000);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, []);

  return (
    <div className="px-5 pt-4 pb-6 text-center">
      <svg viewBox="0 0 64 64" className="mx-auto size-20" aria-hidden>
        <motion.circle cx="32" cy="32" r="29" fill="none" stroke={C.molokhia} strokeWidth="4" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease }} />
        <motion.path d="M20 33l8 8 16-17" fill="none" stroke={C.molokhia} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.5, ease }} />
      </svg>
      <motion.h3 className="mt-3 text-[1.6rem] font-bold" style={display} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
        {t.sentTitle}
      </motion.h3>
      <p className="mt-1 text-[0.9rem]" style={{ color: C.mute }}>
        {t.orderNo} <span className="font-bold tabular-nums">#{orderNo}</span> · {total}
      </p>

      <ol className="mx-auto mt-6 max-w-xs text-start">
        {t.steps.map((s, i) => {
          const done = stage >= i;
          return (
            <li key={s} className="relative flex items-center gap-3 pb-5 last:pb-0">
              {i < t.steps.length - 1 ? (
                <span aria-hidden className="absolute start-[11px] top-6 h-[calc(100%-1.25rem)] w-0.5" style={{ background: "rgb(42 22 12 / 0.12)" }}>
                  <motion.span className="block w-full origin-top" style={{ background: C.molokhia, height: "100%" }} initial={{ scaleY: 0 }} animate={{ scaleY: stage > i ? 1 : 0 }} transition={{ duration: 0.5, ease }} />
                </span>
              ) : null}
              <motion.span
                className="relative grid size-6 shrink-0 place-items-center rounded-full text-[0.7rem] font-bold text-white"
                animate={{ background: done ? C.molokhia : "rgb(42 22 12 / 0.15)", scale: stage === i ? [1, 1.25, 1] : 1 }}
                transition={{ duration: 0.4 }}
              >
                {done ? "✓" : i + 1}
              </motion.span>
              <span className={cn("text-[0.95rem]", done ? "font-semibold" : "opacity-50")}>{s}</span>
              {stage === i && i < t.steps.length - 1 ? <span className="ms-auto size-2 rounded-full motion-safe:animate-ping" style={{ background: C.molokhia }} /> : null}
            </li>
          );
        })}
      </ol>

      <p className="mt-6 text-[0.78rem]" style={{ color: C.mute }}>
        {t.simulated}
      </p>
      <Press onClick={onNew} className="mt-4 w-full rounded-xl py-3.5 font-bold" style={{ background: C.coffee, color: C.saffron }}>
        {t.newOrder}
      </Press>
    </div>
  );
};

export const SufraDemo = ({ locale }: { locale: Locale }) => {
  const [lang, setLang] = useState<Lang>(locale);
  const t = ui[lang];
  const rtl = lang === "ar";
  const toast = useToast();
  const [cart, setCart] = useStored<Line[]>("demo:sufra:cart", []);
  const [active, setActive] = useState(categories[0].id);
  const [dish, setDish] = useState<Dish | null>(null);
  const [size, setSize] = useState<string | undefined>();
  const [extras, setExtras] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [orderOpen, setOrderOpen] = useState(false);
  const [mode, setMode] = useState<"dine" | "delivery">("dine");
  const [address, setAddress] = useState("");
  const [query, setQuery] = useState("");
  const [sent, setSent] = useState<{ no: string; total: number } | null>(null);
  const [scanning, setScanning] = useState(() => {
    try {
      return !sessionStorage.getItem("demo:sufra:scanned") && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return false;
    }
  });
  const sections = useRef<Record<string, HTMLElement | null>>({});
  const tabs = useRef<Record<string, HTMLButtonElement | null>>({});
  const nav = useRef<HTMLElement>(null);
  const lockUntil = useRef(0);
  const bar = useRef<HTMLSpanElement>(null);
  const addBtn = useRef<HTMLButtonElement>(null);

  const fmt = (n: number) => `${n} ${t.currency}`;
  const name = (d: Dish) => d.name[lang];

  // Stable, so the intro's auto-dismiss timer isn't restarted by every re-render behind it.
  const endScan = useCallback(() => {
    try {
      sessionStorage.setItem("demo:sufra:scanned", "1");
    } catch {}
    setScanning(false);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? dishes.filter((d) => d.name.en.toLowerCase().includes(q) || d.name.ar.includes(q)) : dishes;
  }, [query]);

  // The active category is the last section whose top has passed just under the sticky tabs. Short
  // sections (two dishes on a wide screen) still get their turn. A tab tap holds its choice while the
  // page scrolls there. Listens in the capture phase so it also hears the phone preview's own scroller.
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      if (performance.now() < lockUntil.current || !nav.current) return;
      const line = nav.current.getBoundingClientRect().bottom + 12;
      let current = categories[0].id;
      for (const c of categories) {
        const el = sections.current[c.id];
        if (el && el.getBoundingClientRect().top <= line) current = c.id;
      }
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    onScroll();
    return () => {
      document.removeEventListener("scroll", onScroll, { capture: true });
      cancelAnimationFrame(frame);
    };
  }, [filtered]);

  // Keep the active tab centred in the tab strip. Scrolls the strip only: scrollIntoView would also
  // touch the page and cancel the smooth scroll a tab tap just started.
  useEffect(() => {
    const tab = tabs.current[active];
    const strip = tab?.parentElement;
    if (!tab || !strip) return;
    const a = tab.getBoundingClientRect();
    const b = strip.getBoundingClientRect();
    strip.scrollBy({ left: a.left + a.width / 2 - (b.left + b.width / 2), behavior: "smooth" });
  }, [active]);

  const openDish = (d: Dish) => {
    if (d.soldOut) return;
    setDish(d);
    setSize(d.sizes?.[0].id);
    setExtras([]);
    setQty(1);
    setNote("");
  };

  /** Adds to the cart, then flies a "+n" from where the tap happened to the order bar. */
  const add = (d: Dish, opts: { size?: string; extras: string[]; qty: number; note: string }, from: DOMRect | null) => {
    const key = lineKey(d.id, opts.size, opts.extras, opts.note);
    setCart((c) => {
      const i = c.findIndex((l) => l.key === key);
      return i === -1 ? [...c, { key, id: d.id, ...opts }] : c.map((l, j) => (j === i ? { ...l, qty: l.qty + opts.qty } : l));
    });
    requestAnimationFrame(() => requestAnimationFrame(() => void flyTo(from, bar.current, { color: C.tomato, label: `+${opts.qty}` })));
    toast({ text: t.added(name(d), opts.qty), style: { background: C.coffee, color: C.saffron } });
  };

  const addFromSheet = () => {
    if (!dish) return;
    add(dish, { size, extras, qty, note }, addBtn.current?.getBoundingClientRect() ?? null);
    setDish(null);
  };

  const lines = cart.map((l) => {
    const d = dishes.find((x) => x.id === l.id)!;
    return { ...l, dish: d, total: unitPrice(d, l.size, l.extras) * l.qty };
  });
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const fee = mode === "delivery" && subtotal > 0 ? restaurant.deliveryFee : 0;

  const message = [
    `${restaurant.name[lang]} · ${mode === "dine" ? t.table : `${t.delivery}: ${address || "—"}`}`,
    "",
    ...lines.map((l, i) => {
      const parts = [l.dish.sizes?.find((s) => s.id === l.size)?.label[lang], ...l.extras.map((id) => l.dish.extras?.find((x) => x.id === id)?.label[lang])].filter(Boolean);
      return `${i + 1}. ${name(l.dish)} ×${l.qty}${parts.length ? ` (${parts.join("، ")})` : ""}${l.note ? ` — ${l.note}` : ""} = ${fmt(l.total)}`;
    }),
    "",
    fee ? `${t.deliveryFee}: ${fmt(fee)}` : "",
    `${t.total}: ${fmt(subtotal + fee)}`,
  ]
    .filter((x) => x !== undefined)
    .join("\n");

  const newOrder = () => {
    setCart([]);
    setSent(null);
    setOrderOpen(false);
  };
  const closeOrder = () => (sent ? newOrder() : setOrderOpen(false));

  const scrollTo = (id: string, at: number) => {
    lockUntil.current = at + 900;
    setActive(id);
    sections.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const segment = (on: boolean) => cn("relative rounded-lg py-2 text-[0.9rem] font-semibold transition-colors", on ? "text-[#F6EBD9]" : "");

  return (
    <div dir={rtl ? "rtl" : "ltr"} lang={lang} className="min-h-full pb-28" style={{ background: C.tahini, color: C.coffee, ...body }}>
      <AnimatePresence>{scanning ? <ScanIntro key="scan" t={t} onDone={endScan} /> : null}</AnimatePresence>

      {/* Header */}
      <div style={{ background: C.saffron }}>
        <motion.div key={lang} className="mx-auto max-w-3xl px-4 pt-5 pb-4" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[1.9rem] leading-tight font-bold" style={display}>
                {restaurant.name[lang]}
              </p>
              <p className="text-[0.85rem]">
                {t.table} · {restaurant.area[lang]}
              </p>
            </div>
            <Press
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
              className="rounded-full px-3 py-1.5 text-[0.85rem] font-semibold"
              style={{ background: C.coffee, color: C.saffron }}
              lang={lang === "ar" ? "en" : "ar"}
            >
              {lang === "ar" ? "English" : "عربي"}
            </Press>
          </div>
          <label className="mt-4 flex items-center gap-2 rounded-full bg-white/60 px-4 py-2.5 transition-shadow focus-within:shadow-[0_0_0_2px_#2A160C]">
            <span className="sr-only">{t.search}</span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} className="w-full bg-transparent text-[0.95rem] outline-none placeholder:text-[#6A4A35]" />
          </label>
        </motion.div>
      </div>

      {/* Sticky category tabs: the dark pill slides to the active one */}
      <nav ref={nav} className="sticky top-[var(--demo-top,0px)] z-20 border-b" style={{ background: C.saffron, borderColor: "rgb(42 22 12 / 0.12)" }} aria-label="Menu categories">
        <div className="mx-auto flex max-w-3xl gap-1.5 overflow-x-auto px-4 py-2.5 [scrollbar-width:none]">
          {categories.map((c) => (
            <button
              key={c.id}
              ref={(el) => void (tabs.current[c.id] = el)}
              type="button"
              onClick={(e) => scrollTo(c.id, e.timeStamp)}
              aria-current={active === c.id}
              className="relative shrink-0 rounded-full px-3.5 py-1.5 text-[0.88rem] font-semibold whitespace-nowrap"
              style={active === c.id ? { color: C.tahini } : { background: "rgb(42 22 12 / 0.07)" }}
            >
              {active === c.id ? <motion.span layoutId="sufra-tab" className="absolute inset-0 rounded-full" style={{ background: C.coffee }} transition={spring} /> : null}
              <span className="relative">{c.label[lang]}</span>
            </button>
          ))}
        </div>
      </nav>

      <motion.div key={lang} className="mx-auto max-w-3xl px-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.35 }}>
        <AnimatePresence>
          {filtered.length === 0 ? (
            <motion.p key="none" className="py-16 text-center" style={{ color: C.mute }} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
              {t.noResults(query.trim())}
            </motion.p>
          ) : null}
        </AnimatePresence>

        {categories.map((c) => {
          const list = filtered.filter((d) => d.cat === c.id);
          if (!list.length) return null;
          const special = c.id === "specials";
          return (
            <section key={c.id} data-cat={c.id} ref={(el) => void (sections.current[c.id] = el)} className="scroll-mt-16 pt-7">
              <h2 className="text-[1.35rem] font-bold" style={display}>
                {special ? t.special : c.label[lang]}
              </h2>
              <Stagger className={cn("mt-3 grid gap-3", special ? "" : "@xl:grid-cols-2")}>
                <AnimatePresence initial={false}>
                  {list.map((d) => {
                    const simple = !d.sizes && !d.extras;
                    return (
                      <StaggerItem key={d.id} layout className="relative">
                        <motion.button
                          type="button"
                          onClick={() => openDish(d)}
                          disabled={d.soldOut}
                          whileTap={d.soldOut ? undefined : { scale: 0.98 }}
                          className={cn("flex w-full items-center gap-3 rounded-2xl p-3 pe-14 text-start disabled:opacity-55", special && "p-4 pe-16")}
                          style={special ? { background: C.molokhia, color: C.tahini } : { background: C.card }}
                        >
                          <motion.span className="shrink-0" whileHover={{ rotate: -8, scale: 1.04 }} transition={spring}>
                            <Plate art={d.art} className={special ? "size-24" : "size-[4.5rem]"} />
                          </motion.span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-1.5">
                              <span className="font-bold" style={display}>
                                {name(d)}
                              </span>
                              {d.tag ? (
                                <span className="rounded-full px-2 py-0.5 text-[0.68rem] font-semibold text-white" style={{ background: d.tag === "spicy" ? C.tomato : C.molokhia }}>
                                  {tagLabel[d.tag][lang]}
                                </span>
                              ) : null}
                            </span>
                            <span className="mt-0.5 line-clamp-2 block text-[0.82rem]" style={{ color: special ? "rgb(246 235 217 / 0.85)" : C.mute }}>
                              {d.desc[lang]}
                            </span>
                            <span className="mt-1 block text-[0.92rem] font-semibold">{d.soldOut ? t.soldOut : fmt(d.price)}</span>
                          </span>
                        </motion.button>
                        {!d.soldOut ? (
                          <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center">
                            <Press
                              aria-label={`${t.add}: ${name(d)}`}
                              onClick={(e) => (simple ? add(d, { extras: [], qty: 1, note: "" }, e.currentTarget.getBoundingClientRect()) : openDish(d))}
                              className="pointer-events-auto grid size-9 place-items-center rounded-full text-[1.2rem] font-bold"
                              style={{ background: C.coffee, color: C.saffron }}
                            >
                              +
                            </Press>
                          </span>
                        ) : null}
                      </StaggerItem>
                    );
                  })}
                </AnimatePresence>
              </Stagger>
            </section>
          );
        })}
      </motion.div>

      {/* Order bar */}
      <AnimatePresence>
        {count > 0 && !orderOpen ? (
          <motion.div
            key="bar"
            className="fixed inset-x-0 bottom-0 z-30 p-3"
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24 }}
            transition={spring}
          >
            <Press
              onClick={() => setOrderOpen(true)}
              whileHover={{ y: -2 }}
              className="mx-auto flex w-full max-w-3xl items-center justify-between rounded-2xl px-5 py-4 font-semibold shadow-xl"
              style={{ background: C.coffee, color: C.tahini }}
            >
              <span className="flex items-center gap-2.5">
                <span ref={bar} className="grid size-7 place-items-center rounded-full text-[0.85rem]" style={{ background: C.saffron, color: C.coffee }}>
                  <Bump value={count} />
                </span>
                {t.view}
              </span>
              <span className="tabular-nums">
                <AnimatedNumber value={subtotal} /> {t.currency}
              </span>
            </Press>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Dish sheet */}
      <Sheet open={!!dish} onClose={() => setDish(null)} label={dish ? name(dish) : ""} rtl={rtl} style={{ background: C.tahini, color: C.coffee }}>
        {dish ? (
          <>
            <div className="-mt-4 flex justify-center pt-8 pb-3" style={{ background: C.saffron }}>
              <motion.div initial={{ scale: 0.6, rotate: -25, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ ...spring, delay: 0.08 }}>
                <Plate art={dish.art} className="size-44 drop-shadow-[0_16px_18px_rgb(42_22_12/0.3)]" />
              </motion.div>
            </div>
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[1.6rem] leading-tight font-bold" style={display}>
                  {name(dish)}
                </h3>
                <button type="button" onClick={() => setDish(null)} className="text-[0.85rem] underline">
                  {t.close}
                </button>
              </div>
              <p className="mt-1 text-[0.9rem]" style={{ color: C.mute }}>
                {dish.desc[lang]}
              </p>

              {dish.sizes ? (
                <fieldset className="mt-5">
                  <legend className="text-[0.85rem] font-bold">{t.size}</legend>
                  <div className="mt-2 grid grid-cols-3 gap-2">
                    {dish.sizes.map((s) => {
                      const on = size === s.id;
                      return (
                        <label key={s.id} className={cn("relative cursor-pointer rounded-xl border py-2.5 text-center text-[0.88rem] font-semibold transition-colors", on && "text-[#F6EBD9]")} style={{ borderColor: on ? C.coffee : line }}>
                          {on ? <motion.span layoutId="sufra-size" className="absolute inset-0 rounded-[11px]" style={{ background: C.coffee }} transition={spring} /> : null}
                          <input type="radio" name="size" className="sr-only" checked={on} onChange={() => setSize(s.id)} />
                          <span className="relative">
                            {s.label[lang]}
                            {s.add ? <span className="block text-[0.75rem] font-normal">+{s.add}</span> : null}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ) : null}

              {dish.extras ? (
                <fieldset className="mt-5">
                  <legend className="text-[0.85rem] font-bold">{t.extras}</legend>
                  <div className="mt-1">
                    {dish.extras.map((x) => {
                      const on = extras.includes(x.id);
                      return (
                        <label key={x.id} className="flex cursor-pointer items-center justify-between gap-3 border-b py-3 text-[0.92rem]" style={{ borderColor: "rgb(42 22 12 / 0.1)" }}>
                          <span className="flex items-center gap-2.5">
                            <input type="checkbox" className="sr-only" checked={on} onChange={(e) => setExtras((cur) => (e.target.checked ? [...cur, x.id] : cur.filter((y) => y !== x.id)))} />
                            <motion.span aria-hidden className="grid size-5 place-items-center rounded-md border-2 text-[0.7rem] text-white" animate={{ background: on ? C.molokhia : "rgba(0,0,0,0)", borderColor: on ? C.molokhia : line, scale: on ? [1, 1.2, 1] : 1 }} transition={{ duration: 0.25 }}>
                              {on ? "✓" : ""}
                            </motion.span>
                            {x.label[lang]}
                          </span>
                          <span>+{fmt(x.add)}</span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ) : null}

              <label className="mt-5 block">
                <span className="text-[0.85rem] font-bold">{t.note}</span>
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.notePh} className="mt-2 w-full rounded-xl border bg-white/70 px-3 py-2.5 text-[0.92rem] outline-none transition-colors focus:border-[#2A160C]" style={{ borderColor: line }} />
              </label>

              <div className="mt-6 flex gap-2">
                <div className="flex items-center rounded-xl border" style={{ borderColor: line }}>
                  <Press className="size-12 text-[1.2rem]" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="−" whileHover={{}}>
                    −
                  </Press>
                  <span className="w-6 text-center font-bold" aria-live="polite">
                    <Bump value={qty} />
                  </span>
                  <Press className="size-12 text-[1.2rem]" onClick={() => setQty((q) => Math.min(20, q + 1))} aria-label="+" whileHover={{}}>
                    +
                  </Press>
                </div>
                <Press ref={addBtn} onClick={addFromSheet} className="flex-1 rounded-xl font-bold" style={{ background: C.coffee, color: C.saffron }}>
                  {t.addToOrder} · <AnimatedNumber value={unitPrice(dish, size, extras) * qty} /> {t.currency}
                </Press>
              </div>
            </div>
          </>
        ) : null}
      </Sheet>

      {/* Order sheet: review, then the "sent" ticket */}
      <Sheet open={orderOpen} onClose={closeOrder} label={sent ? t.sentTitle : t.order} rtl={rtl} style={{ background: C.tahini, color: C.coffee }}>
        <Screen id={sent ? "sent" : "review"} rtl={rtl}>
          {sent ? (
            <SentView t={t} orderNo={sent.no} total={fmt(sent.total)} onNew={newOrder} />
          ) : (
            <div className="p-5 pt-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[1.5rem] font-bold" style={display}>
                  {t.order}
                </h3>
                <button type="button" onClick={closeOrder} className="text-[0.85rem] underline">
                  {t.close}
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl p-1" style={{ background: "rgb(42 22 12 / 0.07)" }} role="radiogroup">
                {(["dine", "delivery"] as const).map((m) => (
                  <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={segment(mode === m)}>
                    {mode === m ? <motion.span layoutId="sufra-mode" className="absolute inset-0 rounded-lg" style={{ background: C.coffee }} transition={spring} /> : null}
                    <span className="relative">{m === "dine" ? t.dineIn : t.delivery}</span>
                  </button>
                ))}
              </div>
              <AnimatePresence initial={false}>
                {mode === "delivery" ? (
                  <motion.label key="addr" className="block overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease }}>
                    <span className="mt-3 block text-[0.85rem] font-bold">{t.address}</span>
                    <input value={address} onChange={(e) => setAddress(e.target.value)} placeholder={t.addressPh} className="mt-1.5 mb-1 w-full rounded-xl border bg-white/70 px-3 py-2.5 outline-none" style={{ borderColor: line }} />
                  </motion.label>
                ) : null}
              </AnimatePresence>

              <ul className="mt-4">
                {lines.length === 0 ? (
                  <li className="py-6 text-center" style={{ color: C.mute }}>
                    {t.empty}
                  </li>
                ) : null}
                <AnimatePresence initial={false}>
                  {lines.map((l) => (
                    <motion.li
                      key={l.key}
                      layout
                      className="flex items-center gap-3 overflow-hidden border-b py-3"
                      style={{ borderColor: "rgb(42 22 12 / 0.1)" }}
                      exit={{ opacity: 0, height: 0, paddingTop: 0, paddingBottom: 0, x: rtl ? 40 : -40 }}
                      transition={{ duration: 0.3, ease }}
                    >
                      <Plate art={l.dish.art} className="size-12 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{name(l.dish)}</p>
                        <p className="truncate text-[0.78rem]" style={{ color: C.mute }}>
                          {[l.dish.sizes?.find((s) => s.id === l.size)?.label[lang], ...l.extras.map((id) => l.dish.extras?.find((x) => x.id === id)?.label[lang]), l.note].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-[0.9rem]">
                        <Press aria-label="−" whileHover={{}} onClick={() => setCart((c) => c.flatMap((x) => (x.key === l.key ? (x.qty > 1 ? [{ ...x, qty: x.qty - 1 }] : []) : [x])))} className="grid size-7 place-items-center rounded-full border" style={{ borderColor: "rgb(42 22 12 / 0.25)" }}>
                          −
                        </Press>
                        <span className="w-4 text-center font-bold">
                          <Bump value={l.qty} />
                        </span>
                        <Press aria-label="+" whileHover={{}} onClick={() => setCart((c) => c.map((x) => (x.key === l.key ? { ...x, qty: x.qty + 1 } : x)))} className="grid size-7 place-items-center rounded-full border" style={{ borderColor: "rgb(42 22 12 / 0.25)" }}>
                          +
                        </Press>
                      </div>
                      <span className="w-20 text-end text-[0.9rem] font-semibold tabular-nums">
                        <AnimatedNumber value={l.total} /> {t.currency}
                      </span>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>

              <div className="mt-2 space-y-1 pt-3 text-[0.95rem]">
                <p className="flex justify-between">
                  <span>{t.subtotal}</span>
                  <span className="tabular-nums">
                    <AnimatedNumber value={subtotal} /> {t.currency}
                  </span>
                </p>
                <AnimatePresence initial={false}>
                  {fee ? (
                    <motion.p key="fee" className="flex justify-between overflow-hidden" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}>
                      <span>{t.deliveryFee}</span>
                      <span>{fmt(fee)}</span>
                    </motion.p>
                  ) : null}
                </AnimatePresence>
                <p className="flex justify-between text-[1.15rem] font-bold">
                  <span>{t.total}</span>
                  <span className="tabular-nums">
                    <AnimatedNumber value={subtotal + fee} /> {t.currency}
                  </span>
                </p>
              </div>

              <motion.a
                href={lines.length ? `https://wa.me/?text=${encodeURIComponent(message)}` : undefined}
                target="_blank"
                rel="noopener noreferrer"
                aria-disabled={!lines.length}
                onClick={() => lines.length && setSent({ no: String(1000 + ((Date.now() / 1000) % 9000 | 0)), total: subtotal + fee })}
                whileTap={{ scale: 0.97 }}
                className={cn("mt-4 flex items-center justify-center gap-2 rounded-xl py-4 font-bold", !lines.length && "pointer-events-none opacity-40")}
                style={{ background: C.molokhia, color: "#fff" }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.2 1.4 2.5 1.6.3.1.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.4.1.1.1.7-.1 1.3Z" />
                </svg>
                {t.send}
              </motion.a>
              <p className="mt-3 text-center text-[0.78rem]" style={{ color: C.mute }}>
                {t.sent}
              </p>
            </div>
          )}
        </Screen>
      </Sheet>
    </div>
  );
};
