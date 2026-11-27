"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { cn } from "@/lib/utils";
import { Building as BuildingArt } from "./art";
import { AnimatedNumber, Bump, ease, flyTo, Press, Screen, Sheet, spring, Stagger, StaggerItem, useToast } from "./kit";
import { egp, egpShort, installment, projects, statusLabel, unitsOf, type Plan, type Project, type Status, type Unit } from "./maskan-units";
import { useStored } from "./use-stored";

const C = { lime: "#EDE7DC", sand: "#C9B79A", basalt: "#1C1A16", brick: "#8E4229", palm: "#3E5B45", mute: "#5A5244", card: "#FBF8F2" };
const serif = { fontFamily: "var(--font-instrument-serif, ui-serif), Georgia, serif" };
const sans = { fontFamily: "var(--font-inter, var(--font-geist)), system-ui, sans-serif" };
const hair = "rgb(28 26 22 / 0.15)";

type Hold = { unit: string; project: string; ref: string; until: number; down: number; years: number; every: "month" | "quarter" };
type Viewing = { unit: string; day: string; slot: string; ref: string };
type Mode = "unit" | "reserve" | "held" | "viewing" | "booked";

const days = ["Sat 14", "Sun 15", "Mon 16", "Tue 17", "Wed 18"];
const slots = ["10:00", "11:30", "13:00", "16:00", "18:30"];
const downs = [10, 15, 20, 30];
const phoneOk = (p: string) => /^(\+?20)?0?1[0125]\d{8}$/.test(p.replace(/[\s-]/g, ""));
const refNo = (prefix: string) => `${prefix}-${String(Math.floor(Date.now() / 1000) % 9000 + 1000)}`;

/** How each sales status looks on the building, the legend and the unit sheet. */
const look: Record<Status | "yours", { bg: string; fg: string; border?: string; label: string }> = {
  available: { bg: C.palm, fg: C.lime, label: "Available" },
  reserved: { bg: C.sand, fg: C.basalt, label: "Reserved" },
  sold: { bg: "rgb(28 26 22 / 0.12)", fg: "rgb(28 26 22 / 0.45)", label: "Sold" },
  soon: { bg: "transparent", fg: C.brick, border: `1.5px dashed ${C.brick}`, label: "Launching soon" },
  yours: { bg: C.brick, fg: C.lime, label: "Held for you" },
};

/* ---------- Floor plans: one simple drawing per layout, drawn in on open ---------- */

const plans: Record<Plan, [string, number, number, number, number][]> = {
  A: [["Living", 0, 0, 62, 48], ["Kitchen", 62, 0, 28, 24], ["Master", 90, 0, 30, 42], ["Bed 2", 62, 24, 28, 30], ["Bath", 90, 42, 30, 14], ["Bed 3", 0, 48, 40, 32], ["Bath", 40, 48, 22, 16], ["Entry", 40, 64, 22, 16], ["Balcony", 62, 54, 58, 26]],
  B: [["Living", 0, 0, 66, 50], ["Kitchen", 66, 0, 26, 26], ["Bed 1", 92, 0, 28, 44], ["Bath", 66, 26, 26, 18], ["Bed 2", 0, 50, 46, 30], ["Entry", 46, 50, 20, 30], ["Balcony", 66, 44, 54, 36]],
  C: [["Living", 0, 0, 56, 44], ["Kitchen", 56, 0, 26, 22], ["Master", 82, 0, 38, 38], ["Bath", 56, 22, 26, 16], ["Bed 2", 0, 44, 40, 36], ["Bed 3", 40, 44, 40, 36], ["Bath", 80, 38, 20, 20], ["Laundry", 100, 38, 20, 20], ["Balcony", 80, 58, 40, 22]],
};

const FloorPlan = ({ plan }: { plan: Plan }) => (
  <svg viewBox="-2 -2 124 84" className="w-full" role="img" aria-label={`Floor plan, layout ${plan}`}>
    {plans[plan].map(([label, x, y, w, h], i) => (
      <g key={`${label}-${i}`}>
        <motion.rect
          x={x}
          y={y}
          width={w}
          height={h}
          fill={label === "Balcony" ? "#E4EDE6" : C.card}
          stroke={C.basalt}
          strokeWidth="0.8"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.05 * i, ease }}
        />
        <motion.text x={x + w / 2} y={y + h / 2 + 1.4} textAnchor="middle" fontSize="4" fill={C.mute} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 + 0.05 * i }}>
          {label}
        </motion.text>
      </g>
    ))}
  </svg>
);

/* ---------- Small pieces ---------- */

const Pill = ({ status, yours }: { status: Status; yours?: boolean }) => {
  const l = look[yours ? "yours" : status];
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-1 text-[0.72rem] font-semibold" style={{ background: l.bg === "transparent" ? C.card : l.bg, color: l.fg, border: l.border }}>
      {l.label}
    </span>
  );
};

const Check = () => (
  <svg viewBox="0 0 64 64" className="size-16" aria-hidden>
    <motion.circle cx="32" cy="32" r="29" fill="none" stroke={C.lime} strokeWidth="4" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease }} />
    <motion.path d="M20 33l8 8 16-17" fill="none" stroke={C.lime} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.4, delay: 0.5, ease }} />
  </svg>
);

/** "Sold" grey disappears on the dark feature card, so it gets a light tint there. */
const onDarkSold = "rgb(237 231 220 / 0.18)";

const field = "mt-1 w-full rounded-xl border bg-white px-3 py-2.5 text-[0.95rem] text-[#1C1A16] outline-none transition-colors focus:border-[#1C1A16]";

export const MaskanDemo = () => {
  const toast = useToast();
  const [projectId, setProjectId] = useState<string | null>(null);
  const [buildingId, setBuildingId] = useState<string>("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [beds, setBeds] = useState(0);
  const [open, setOpen] = useState<Unit | null>(null);
  const [mode, setMode] = useState<Mode>("unit");
  const [down, setDown] = useState(10);
  const [years, setYears] = useState(8);
  const [every, setEvery] = useState<"month" | "quarter">("month");
  const [day, setDay] = useState(days[1]);
  const [slot, setSlot] = useState(slots[1]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [compareOpen, setCompareOpen] = useState(false);
  const [holds, setHolds] = useStored<Hold[]>("demo:maskan:holds", []);
  const [viewings, setViewings] = useStored<Viewing[]>("demo:maskan:viewings", []);
  const [compare, setCompare] = useStored<string[]>("demo:maskan:compare", []);
  const [notified, setNotified] = useStored<string[]>("demo:maskan:notified", []);
  const compareBtn = useRef<HTMLButtonElement>(null);

  const project = projects.find((p) => p.id === projectId) ?? null;
  const allUnits = useMemo(() => projects.flatMap((p) => unitsOf(p).map((u) => ({ ...u, project: p.id }))), []);
  const unitsByProject = useMemo(() => Object.fromEntries(projects.map((p) => [p.id, unitsOf(p)])), []);
  const held = (u: Unit) => holds.some((h) => h.unit === u.id && h.until > 0);
  const statusOf = (u: Unit): Status => (held(u) ? "reserved" : u.status);
  const findUnit = (id: string) => allUnits.find((u) => `${u.project}:${u.id}` === id) ?? null;
  const key = (u: Unit) => `${projectOf(u)}:${u.id}`;
  const projectOf = (u: Unit) => (u as Unit & { project?: string }).project ?? projectId ?? "";

  const openProject = (p: Project) => {
    setProjectId(p.id);
    setBuildingId(p.buildings[0].id);
    setOnlyAvailable(false);
    setBeds(0);
  };

  const openUnit = (u: Unit) => {
    setOpen({ ...u, project: projectId } as Unit);
    setMode(held(u) ? "held" : "unit");
    setDown(10);
    setYears(8);
    setEvery("month");
    setError("");
  };

  const toggleCompare = (u: Unit, from: Element | null) => {
    const k = key(u);
    if (compare.includes(k)) return setCompare((c) => c.filter((x) => x !== k));
    if (compare.length >= 3) return toast({ text: "Compare up to 3 units at a time", style: { background: C.basalt, color: C.lime } });
    setCompare((c) => [...c, k]);
    void flyTo(from, compareBtn.current, { color: C.brick, label: "+" });
  };

  const validContact = () => {
    if (name.trim().length < 2) return setError("Please add your name."), false;
    if (!phoneOk(phone)) return setError("Add an Egyptian mobile number, e.g. 010 1234 5678."), false;
    setError("");
    return true;
  };

  const reserve = (e: FormEvent) => {
    e.preventDefault();
    if (!open || !validContact()) return;
    const until = performance.timeOrigin + e.timeStamp + 48 * 3600 * 1000;
    setHolds((list) => [{ unit: open.id, project: projectOf(open), ref: refNo("MSK"), until, down, years, every }, ...list.filter((h) => h.unit !== open.id)]);
    setMode("held");
  };

  const bookViewing = (e: FormEvent) => {
    e.preventDefault();
    if (!open || !validContact()) return;
    setViewings((list) => [{ unit: open.id, day, slot, ref: refNo("V") }, ...list]);
    setMode("booked");
  };

  const notify = (e: FormEvent) => {
    e.preventDefault();
    if (!open) return;
    if (!phoneOk(phone)) return setError("Add an Egyptian mobile number, e.g. 010 1234 5678.");
    setError("");
    setNotified((n) => [...n, key(open)]);
    toast({ text: "Done. You'll get a WhatsApp message the day it launches.", style: { background: C.palm, color: C.lime } });
  };

  const showSimilar = (u: Unit) => {
    setOpen(null);
    setBeds(u.beds);
    setOnlyAvailable(true);
    toast({ text: `Showing available ${u.beds}-bedroom units`, style: { background: C.basalt, color: C.lime } });
  };

  const cancelHold = (u: Unit) => {
    setHolds((list) => list.filter((h) => h.unit !== u.id));
    setMode("unit");
    toast({ text: `Hold on ${u.id} released`, style: { background: C.basalt, color: C.lime } });
  };

  /* ---------- Home ---------- */

  const Home = (
    <div>
      <section className="px-4 pt-10 pb-8 @3xl:px-8 @3xl:pt-14">
        <p className="text-[0.78rem] tracking-[0.18em] uppercase" style={{ color: C.mute }}>
          Maskan Developments · New homes
        </p>
        <h1 className="mt-3 max-w-3xl text-[2.7rem] leading-[0.95] @3xl:text-[4.4rem]" style={serif}>
          Pick your exact unit.
          <br />
          <em style={{ color: C.brick }}>Know your real monthly payment.</em>
        </h1>
        <p className="mt-4 max-w-xl text-[1rem] leading-relaxed" style={{ color: C.mute }}>
          No &ldquo;price in DM&rdquo;. Every unit in our buildings is on screen with its status, layout and payment plan.
        </p>

        {/* The two things this site does, explained up front */}
        <Stagger className="mt-8 grid gap-4 @3xl:grid-cols-2">
          <StaggerItem className="rounded-3xl p-6" style={{ background: C.basalt, color: C.lime }}>
            <p className="text-[0.78rem] tracking-[0.18em] opacity-70">01</p>
            <h2 className="mt-2 text-[1.9rem] leading-none" style={serif}>
              Choose from the live building
            </h2>
            <p className="mt-3 text-[0.92rem] leading-relaxed opacity-85">Floor by floor, see which units are available, reserved, sold or launching later. Tap one to see its plan, view and price.</p>
            <div className="mt-5 grid grid-cols-6 gap-1.5" aria-hidden>
              {(["available", "sold", "available", "reserved", "soon", "available", "sold", "available", "available", "reserved", "sold", "soon"] as Status[]).map((s, i) => (
                <motion.span
                  key={i}
                  className="h-6 rounded-md"
                  style={{ background: s === "sold" ? onDarkSold : look[s].bg, border: look[s].border }}
                  animate={i === 2 ? { scale: [1, 1.12, 1], boxShadow: ["0 0 0 0 rgba(237,231,220,0)", "0 0 0 3px rgba(237,231,220,0.6)", "0 0 0 0 rgba(237,231,220,0)"] } : undefined}
                  transition={{ duration: 1.8, repeat: Infinity, repeatDelay: 0.8 }}
                />
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[0.75rem] opacity-80">
              {(["available", "reserved", "sold", "soon"] as Status[]).map((s) => (
                <span key={s} className="flex items-center gap-1.5">
                  <span className="size-2.5 rounded-sm" style={{ background: s === "sold" ? onDarkSold : look[s].bg, border: look[s].border }} />
                  {statusLabel[s]}
                </span>
              ))}
            </div>
          </StaggerItem>
          <StaggerItem className="rounded-3xl p-6" style={{ background: C.card }}>
            <p className="text-[0.78rem] tracking-[0.18em]" style={{ color: C.mute }}>
              02
            </p>
            <h2 className="mt-2 text-[1.9rem] leading-none" style={serif}>
              Real installments, before you call
            </h2>
            <p className="mt-3 text-[0.92rem] leading-relaxed" style={{ color: C.mute }}>
              Pick a down payment and the number of years. The monthly or quarterly payment updates on the spot, then hold the unit for 48 hours.
            </p>
            <div className="mt-5 rounded-2xl p-4" style={{ background: C.lime }}>
              <p className="text-[0.78rem]" style={{ color: C.mute }}>
                3-bed, 168 m² · 10% down · 8 years
              </p>
              <p className="mt-1 text-[2rem] leading-none" style={serif}>
                {egp(installment(7_730_000, 10, 8, "month"))}
                <span className="text-[0.9rem]"> / month</span>
              </p>
            </div>
          </StaggerItem>
        </Stagger>
      </section>

      <section className="px-4 pb-16 @3xl:px-8">
        <h2 className="text-[2rem] leading-none" style={serif}>
          Our projects
        </h2>
        <Stagger className="mt-5 grid gap-4 @3xl:grid-cols-3">
          {projects.map((p) => {
            const units = unitsByProject[p.id];
            const avail = units.filter((u) => statusOf(u) === "available");
            const from = Math.min(...avail.map((u) => u.price));
            return (
              <StaggerItem key={p.id}>
                <motion.button type="button" onClick={() => openProject(p)} whileHover={{ y: -4 }} whileTap={{ scale: 0.98 }} transition={spring} className="block w-full overflow-hidden rounded-3xl text-start" style={{ background: C.card }}>
                  <BuildingArt art={p.art} className="aspect-[4/3] w-full" />
                  <span className="block p-5">
                    <span className="block text-[0.8rem]" style={{ color: C.mute }}>
                      {p.area} · Delivery {p.delivery}
                    </span>
                    <span className="mt-1 block text-[1.7rem] leading-none" style={serif}>
                      {p.name}
                    </span>
                    <span className="mt-3 flex items-center justify-between text-[0.88rem]">
                      <span>
                        <strong style={{ color: C.palm }}>{avail.length}</strong> of {units.length} available
                      </span>
                      <span>from {egpShort(from)}</span>
                    </span>
                    <span className="mt-4 flex items-center justify-center rounded-xl py-3 text-[0.92rem] font-medium" style={{ background: C.basalt, color: C.lime }}>
                      Choose your unit →
                    </span>
                  </span>
                </motion.button>
              </StaggerItem>
            );
          })}
        </Stagger>

        <ol className="mt-10 grid gap-3 @3xl:grid-cols-3">
          {["Pick a building and a unit", "See its plan and your installment", "Hold it for 48 hours, or book a viewing"].map((s, i) => (
            <li key={s} className="flex items-center gap-3 rounded-2xl p-4" style={{ background: "rgb(28 26 22 / 0.05)" }}>
              <span className="grid size-8 shrink-0 place-items-center rounded-full text-[0.85rem] font-semibold" style={{ background: C.basalt, color: C.lime }}>
                {i + 1}
              </span>
              <span className="text-[0.92rem]">{s}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );

  /* ---------- Project: the building ---------- */

  const ProjectView = (p: Project) => {
    const units = unitsByProject[p.id];
    const b = p.buildings.find((x) => x.id === buildingId) ?? p.buildings[0];
    const inBuilding = units.filter((u) => u.building === b.id);
    const counts = (["available", "reserved", "sold", "soon"] as Status[]).map((s) => [s, inBuilding.filter((u) => statusOf(u) === s).length] as const);
    const matches = (u: Unit) => (!onlyAvailable || statusOf(u) === "available") && (beds === 0 || u.beds === beds);
    const shown = inBuilding.filter(matches).length;
    const floors = Array.from({ length: b.floors }, (_, i) => b.floors - i);

    return (
      <div className="px-4 pt-6 pb-28 @3xl:px-8">
        <button type="button" onClick={() => setProjectId(null)} className="text-[0.85rem] underline-offset-4 hover:underline" style={{ color: C.mute }}>
          ← All projects
        </button>
        <div className="mt-3 grid gap-6 @4xl:grid-cols-[1fr_1.3fr] @4xl:items-start">
          <div className="@4xl:sticky @4xl:top-[calc(var(--demo-top,0px)+5rem)]">
            <p className="text-[0.82rem]" style={{ color: C.mute }}>
              {p.area} · Delivery {p.delivery}
            </p>
            <h1 className="mt-1 text-[2.6rem] leading-none @3xl:text-[3.4rem]" style={serif}>
              {p.name}
            </h1>
            <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed" style={{ color: C.mute }}>
              {p.tagline}
            </p>
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {p.amenities.map((a) => (
                <li key={a} className="rounded-full border px-3 py-1 text-[0.78rem]" style={{ borderColor: hair }}>
                  {a}
                </li>
              ))}
            </ul>

            {/* Building switch */}
            {p.buildings.length > 1 ? (
              <div className="mt-6 inline-grid grid-flow-col gap-1 rounded-full border p-1" style={{ borderColor: hair }} role="radiogroup" aria-label="Building">
                {p.buildings.map((x) => (
                  <button key={x.id} type="button" role="radio" aria-checked={b.id === x.id} onClick={() => setBuildingId(x.id)} className={cn("relative rounded-full px-4 py-1.5 text-[0.88rem]", b.id === x.id && "text-[#EDE7DC]")}>
                    {b.id === x.id ? <motion.span layoutId="maskan-building" className="absolute inset-0 rounded-full" style={{ background: C.basalt }} transition={spring} /> : null}
                    <span className="relative">{x.name}</span>
                  </button>
                ))}
              </div>
            ) : null}

            {/* Legend with live counts */}
            <ul className="mt-5 grid grid-cols-2 gap-2 text-[0.85rem]">
              {counts.map(([s, n]) => (
                <li key={s} className="flex items-center gap-2 rounded-xl px-3 py-2" style={{ background: C.card }}>
                  <span className="size-3.5 shrink-0 rounded" style={{ background: look[s].bg, border: look[s].border }} />
                  {statusLabel[s]}
                  <strong className="ms-auto tabular-nums">
                    <Bump value={n} />
                  </strong>
                </li>
              ))}
            </ul>

            {/* Filters */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <Press onClick={() => setOnlyAvailable((v) => !v)} aria-pressed={onlyAvailable} className="rounded-full border px-3.5 py-1.5 text-[0.85rem]" style={onlyAvailable ? { background: C.palm, color: C.lime, borderColor: C.palm } : { borderColor: hair }}>
                Available only
              </Press>
              <div className="flex gap-1" role="radiogroup" aria-label="Bedrooms">
                {[0, 2, 3].map((n) => (
                  <Press key={n} role="radio" aria-checked={beds === n} onClick={() => setBeds(n)} className="rounded-full border px-3 py-1.5 text-[0.85rem]" style={beds === n ? { background: C.basalt, color: C.lime, borderColor: C.basalt } : { borderColor: hair }}>
                    {n === 0 ? "Any beds" : `${n} bed`}
                  </Press>
                ))}
              </div>
            </div>
            <p className="mt-3 text-[0.85rem]" style={{ color: C.mute }}>
              {shown} of {inBuilding.length} units match
            </p>
            {b.launch ? (
              <p className="mt-3 rounded-xl px-3 py-2.5 text-[0.85rem]" style={{ border: look.soon.border, color: C.brick }}>
                Floors {b.launch.fromFloor}–{b.floors} launch in {b.launch.when}. Tap a dashed unit to get notified.
              </p>
            ) : null}
          </div>

          {/* The building elevation: one button per unit */}
          <motion.div key={`${p.id}-${b.id}`} className="rounded-3xl p-3 @3xl:p-5" style={{ background: C.card }} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease }}>
            <div className="mx-auto h-3 w-2/3 rounded-t-lg" style={{ background: C.sand }} aria-hidden />
            <div className="rounded-xl border p-2" style={{ borderColor: hair, background: C.lime }}>
              <Stagger gap={0.035} className="grid gap-1.5">
                {floors.map((f) => (
                  <StaggerItem key={f} className="grid items-center gap-1.5" style={{ gridTemplateColumns: `2.2rem repeat(${b.perFloor}, minmax(0, 1fr))` }}>
                    <span className="text-center text-[0.72rem] tabular-nums" style={{ color: C.mute }}>
                      F{f}
                    </span>
                    {inBuilding
                      .filter((u) => u.floor === f)
                      .sort((a, z) => a.pos - z.pos)
                      .map((u) => {
                        const s = statusOf(u);
                        const l = look[held(u) ? "yours" : s];
                        const dim = !matches(u);
                        return (
                          <motion.button
                            key={u.id}
                            type="button"
                            onClick={() => openUnit(u)}
                            aria-label={`Unit ${u.id}, floor ${u.floor}, ${u.beds} bedrooms, ${u.size} square metres, ${held(u) ? "held for you" : statusLabel[s]}, ${egpShort(u.price)}`}
                            whileHover={{ y: -2, scale: 1.04 }}
                            whileTap={{ scale: 0.95 }}
                            animate={{ opacity: dim ? 0.22 : 1 }}
                            transition={spring}
                            className={cn("relative flex h-12 flex-col items-center justify-center rounded-lg text-[0.68rem] leading-tight @3xl:h-14", s === "sold" && "line-through")}
                            style={{ background: l.bg, color: l.fg, border: l.border }}
                          >
                            <span className="font-semibold">{u.id.split("-")[1]}</span>
                            <span className="opacity-80">{u.beds}BR</span>
                          </motion.button>
                        );
                      })}
                  </StaggerItem>
                ))}
              </Stagger>
            </div>
            <div className="mx-auto mt-0 h-2 rounded-b-xl" style={{ background: "rgb(28 26 22 / 0.08)" }} aria-hidden />
            <p className="mt-3 text-center text-[0.78rem]" style={{ color: C.mute }}>
              {b.name} · tap a unit for its plan and price
            </p>
          </motion.div>
        </div>
      </div>
    );
  };

  /* ---------- Unit sheet ---------- */

  const hold = open ? holds.find((h) => h.unit === open.id) : undefined;
  const pay = open ? installment(open.price, down, years, every) : 0;
  const openProjectData = open ? projects.find((p) => p.id === projectOf(open)) : undefined;
  const openBuilding = openProjectData?.buildings.find((b) => b.id === open?.building);

  const UnitView = (u: Unit) => {
    const s = statusOf(u);
    const isNotified = notified.includes(key(u));
    return (
      <div className="p-5 pt-2 @3xl:p-7 @3xl:pt-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[0.82rem]" style={{ color: C.mute }}>
              {openProjectData?.name} · {openBuilding?.name} · Floor {u.floor}
            </p>
            <h2 className="mt-1 text-[2rem] leading-none" style={serif}>
              Unit {u.id}
            </h2>
          </div>
          <Pill status={s} yours={held(u)} />
        </div>

        <div className="mt-4 rounded-2xl p-3" style={{ background: "#fff" }}>
          <FloorPlan plan={u.plan} />
        </div>

        <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-[0.8rem]">
          {[
            ["Bedrooms", u.beds],
            ["Baths", u.baths],
            ["Area", `${u.size} m²`],
            ["View", u.view],
            ["Layout", u.plan],
            ["Delivery", openProjectData?.delivery ?? ""],
          ].map(([k, v]) => (
            <div key={k} className="rounded-xl py-2" style={{ background: C.card }}>
              <dt style={{ color: C.mute }}>{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        <p className="mt-4 text-[1.7rem] leading-none" style={serif}>
          {egp(u.price)}
        </p>

        {/* Payment plan */}
        <div className="mt-3 rounded-2xl p-4" style={{ background: C.basalt, color: C.lime }}>
          <div className="flex items-center justify-between gap-2">
            <p className="text-[0.82rem] opacity-80">Payment plan</p>
            <div className="grid grid-cols-2 rounded-full p-0.5" style={{ background: "rgb(237 231 220 / 0.12)" }} role="radiogroup" aria-label="Pay every">
              {(["month", "quarter"] as const).map((e) => (
                <button key={e} type="button" role="radio" aria-checked={every === e} onClick={() => setEvery(e)} className={cn("relative rounded-full px-3 py-1 text-[0.78rem] capitalize", every === e && "text-[#1C1A16]")}>
                  {every === e ? <motion.span layoutId="maskan-every" className="absolute inset-0 rounded-full" style={{ background: C.lime }} transition={spring} /> : null}
                  <span className="relative">{e === "month" ? "Monthly" : "Quarterly"}</span>
                </button>
              ))}
            </div>
          </div>
          <p className="mt-3 text-[0.8rem] opacity-80">Down payment</p>
          <div className="mt-1.5 grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Down payment">
            {downs.map((d) => (
              <button key={d} type="button" role="radio" aria-checked={down === d} onClick={() => setDown(d)} className={cn("relative rounded-lg py-2 text-[0.85rem]", down === d && "text-[#1C1A16]")} style={{ background: "rgb(237 231 220 / 0.08)" }}>
                {down === d ? <motion.span layoutId="maskan-down" className="absolute inset-0 rounded-lg" style={{ background: C.sand }} transition={spring} /> : null}
                <span className="relative">{d}%</span>
              </button>
            ))}
          </div>
          <label className="mt-3 block text-[0.8rem]">
            <span className="opacity-80">Years · </span>
            <strong>{years}</strong>
            <input type="range" min={1} max={10} value={years} onChange={(e) => setYears(Number(e.target.value))} className="mt-2 w-full accent-[#C9B79A]" />
          </label>
          <p className="mt-3 text-[2.1rem] leading-none tabular-nums" style={serif} aria-live="polite">
            EGP <AnimatedNumber value={pay} />
            <span className="text-[0.9rem]"> / {every}</span>
          </p>
          <p className="mt-1 text-[0.75rem] opacity-70">
            Down payment {egp((u.price * down) / 100)} · equal installments, no interest
          </p>
        </div>

        {/* Actions depend on the unit's status */}
        <div className="mt-4 grid gap-2">
          {held(u) ? null : s === "available" ? (
            <Press onClick={() => setMode("reserve")} className="rounded-xl py-3.5 text-[0.95rem] font-medium" style={{ background: C.brick, color: C.lime }}>
              Hold this unit for 48 hours
            </Press>
          ) : s === "sold" ? (
            <>
              <p className="rounded-xl px-3 py-2.5 text-[0.85rem]" style={{ background: C.card, color: C.mute }}>
                This unit is sold.
              </p>
              <Press onClick={() => showSimilar(u)} className="rounded-xl py-3.5 text-[0.95rem] font-medium" style={{ background: C.basalt, color: C.lime }}>
                Show similar available units
              </Press>
            </>
          ) : s === "reserved" ? (
            <p className="rounded-xl px-3 py-2.5 text-[0.85rem]" style={{ background: C.card, color: C.mute }}>
              Reserved by another buyer while they confirm. Book a viewing to see the building, or pick another unit.
            </p>
          ) : isNotified ? (
            <p className="rounded-xl px-3 py-2.5 text-[0.85rem]" style={{ background: C.card, color: C.palm }}>
              You&apos;ll get a WhatsApp message when floor {u.floor} launches in {openBuilding?.launch?.when}.
            </p>
          ) : (
            <form onSubmit={notify} noValidate className="rounded-xl p-3" style={{ border: look.soon.border }}>
              <p className="text-[0.85rem]" style={{ color: C.brick }}>
                Launches in {openBuilding?.launch?.when}. Get a WhatsApp message on launch day.
              </p>
              <div className="mt-2 flex gap-2">
                <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="010 1234 5678" dir="ltr" aria-label="Mobile" className={cn(field, "mt-0")} style={{ borderColor: hair }} />
                <Press type="submit" className="shrink-0 rounded-xl px-4 text-[0.88rem] font-medium" style={{ background: C.brick, color: C.lime }}>
                  Notify me
                </Press>
              </div>
              {error ? (
                <p className="mt-2 text-[0.8rem] text-[#B42318]" role="alert">
                  {error}
                </p>
              ) : null}
            </form>
          )}
          <div className="grid grid-cols-2 gap-2">
            {s !== "soon" && s !== "sold" ? (
              <Press onClick={() => setMode("viewing")} className="rounded-xl border py-3 text-[0.9rem]" style={{ borderColor: hair }}>
                Book a viewing
              </Press>
            ) : null}
            <Press onClick={(e) => toggleCompare(u, e.currentTarget)} aria-pressed={compare.includes(key(u))} className={cn("rounded-xl border py-3 text-[0.9rem]", (s === "soon" || s === "sold") && "col-span-2")} style={compare.includes(key(u)) ? { background: C.basalt, color: C.lime, borderColor: C.basalt } : { borderColor: hair }}>
              {compare.includes(key(u)) ? "✓ In compare" : "+ Compare"}
            </Press>
          </div>
          {held(u) && hold ? (
            <button type="button" onClick={() => setMode("held")} className="text-[0.85rem] underline" style={{ color: C.brick }}>
              Held for you · ref {hold.ref}
            </button>
          ) : null}
        </div>
      </div>
    );
  };

  const ContactFields = (
    <>
      <label className="mt-4 block text-[0.8rem]" style={{ color: C.mute }}>
        Name
        <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={field} style={{ borderColor: hair }} />
      </label>
      <label className="mt-3 block text-[0.8rem]" style={{ color: C.mute }}>
        Mobile
        <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="010 1234 5678" dir="ltr" className={field} style={{ borderColor: hair }} />
      </label>
      {error ? (
        <p className="mt-2 text-[0.82rem] text-[#B42318]" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );

  const ReserveView = (u: Unit) => (
    <form onSubmit={reserve} noValidate className="p-5 pt-2 @3xl:p-7 @3xl:pt-3">
      <button type="button" onClick={() => setMode("unit")} className="text-[0.85rem]" style={{ color: C.mute }}>
        ← Back to unit {u.id}
      </button>
      <h2 className="mt-2 text-[2rem] leading-none" style={serif}>
        Hold unit {u.id}
      </h2>
      <p className="mt-2 text-[0.9rem] leading-relaxed" style={{ color: C.mute }}>
        Nobody else can reserve it for 48 hours while our sales advisor calls you to confirm the contract and payment plan.
      </p>
      <dl className="mt-4 grid grid-cols-2 gap-2 text-[0.85rem]">
        {[
          ["Price", egp(u.price)],
          ["Down payment", `${down}% · ${egpShort((u.price * down) / 100)}`],
          ["Plan", `${years} years, ${every === "month" ? "monthly" : "quarterly"}`],
          [every === "month" ? "Monthly" : "Quarterly", egp(installment(u.price, down, years, every))],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl p-3" style={{ background: C.card }}>
            <dt style={{ color: C.mute }}>{k}</dt>
            <dd className="font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      {ContactFields}
      <Press type="submit" className="mt-4 w-full rounded-xl py-3.5 text-[0.95rem] font-medium" style={{ background: C.brick, color: C.lime }}>
        Hold for 48 hours
      </Press>
      <p className="mt-2 text-center text-[0.75rem]" style={{ color: C.mute }}>
        Demo: no payment is taken and no data leaves your browser.
      </p>
    </form>
  );

  const HeldView = (u: Unit) => {
    const h = holds.find((x) => x.unit === u.id);
    const until = h ? new Date(h.until) : null;
    return (
      <div className="p-5 pt-2 @3xl:p-7 @3xl:pt-3">
        <div className="rounded-3xl p-6 text-center" style={{ background: C.palm, color: C.lime }} role="status">
          <div className="flex justify-center">
            <Check />
          </div>
          <p className="mt-3 text-[2rem] leading-none" style={serif}>
            Unit {u.id} is yours for 48 hours
          </p>
          <p className="mt-3 text-[0.92rem] opacity-90">
            Reference <strong>{h?.ref}</strong>
            {until ? ` · until ${until.toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" })}` : ""}. A sales advisor will call {name.trim() || "you"} to confirm the contract.
          </p>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Press onClick={() => setMode("unit")} className="rounded-xl border py-3 text-[0.9rem]" style={{ borderColor: hair }}>
            See the unit
          </Press>
          <Press onClick={() => cancelHold(u)} className="rounded-xl border py-3 text-[0.9rem]" style={{ borderColor: hair, color: C.brick }}>
            Release the hold
          </Press>
        </div>
      </div>
    );
  };

  const ViewingView = (u: Unit) => (
    <form onSubmit={bookViewing} noValidate className="p-5 pt-2 @3xl:p-7 @3xl:pt-3">
      <button type="button" onClick={() => setMode("unit")} className="text-[0.85rem]" style={{ color: C.mute }}>
        ← Back to unit {u.id}
      </button>
      <h2 className="mt-2 text-[2rem] leading-none" style={serif}>
        Book a viewing
      </h2>
      <p className="mt-4 text-[0.8rem]" style={{ color: C.mute }}>
        Day
      </p>
      <div className="mt-1.5 grid grid-cols-5 gap-1" role="radiogroup" aria-label="Day">
        {days.map((d) => (
          <button key={d} type="button" role="radio" aria-checked={day === d} onClick={() => setDay(d)} className={cn("relative rounded-lg py-2 text-[0.75rem]", day === d && "text-[#EDE7DC]")} style={{ background: C.card }}>
            {day === d ? <motion.span layoutId="maskan-day" className="absolute inset-0 rounded-lg" style={{ background: C.brick }} transition={spring} /> : null}
            <span className="relative">{d}</span>
          </button>
        ))}
      </div>
      <p className="mt-3 text-[0.8rem]" style={{ color: C.mute }}>
        Time
      </p>
      <div className="mt-1.5 grid grid-cols-5 gap-1" role="radiogroup" aria-label="Time">
        {slots.map((s) => (
          <button key={s} type="button" role="radio" aria-checked={slot === s} onClick={() => setSlot(s)} className={cn("relative rounded-lg py-2 text-[0.75rem]", slot === s && "text-[#EDE7DC]")} style={{ background: C.card }}>
            {slot === s ? <motion.span layoutId="maskan-slot" className="absolute inset-0 rounded-lg" style={{ background: C.basalt }} transition={spring} /> : null}
            <span className="relative">{s}</span>
          </button>
        ))}
      </div>
      {ContactFields}
      <Press type="submit" className="mt-4 w-full rounded-xl py-3.5 text-[0.95rem] font-medium" style={{ background: C.basalt, color: C.lime }}>
        Confirm {day} · {slot}
      </Press>
    </form>
  );

  const BookedView = (u: Unit) => {
    const v = viewings.find((x) => x.unit === u.id);
    return (
      <div className="p-5 pt-2 @3xl:p-7 @3xl:pt-3">
        <div className="rounded-3xl p-6 text-center" style={{ background: C.basalt, color: C.lime }} role="status">
          <div className="flex justify-center">
            <Check />
          </div>
          <p className="mt-3 text-[2rem] leading-none" style={serif}>
            Viewing booked
          </p>
          <p className="mt-3 text-[0.92rem] opacity-90">
            {v?.day} at {v?.slot}, {openProjectData?.name}. Reference <strong>{v?.ref}</strong>. You&apos;ll get the location pin on WhatsApp.
          </p>
        </div>
        <Press onClick={() => setMode("unit")} className="mt-3 w-full rounded-xl border py-3 text-[0.9rem]" style={{ borderColor: hair }}>
          Back to unit {u.id}
        </Press>
      </div>
    );
  };

  const compared = compare.map(findUnit).filter(Boolean) as (Unit & { project: string })[];

  return (
    <div className="min-h-full" style={{ background: C.lime, color: C.basalt, ...sans }}>
      <div className="sticky top-[var(--demo-top,0px)] z-20 flex items-center justify-between border-b px-4 py-3 @3xl:px-8" style={{ background: C.lime, borderColor: "rgb(28 26 22 / 0.12)" }}>
        <button type="button" onClick={() => setProjectId(null)} className="text-[1.8rem] leading-none italic" style={serif}>
          Maskan
        </button>
        <div className="flex items-center gap-2 text-[0.85rem]">
          {holds.length ? (
            <span className="rounded-full px-3 py-1.5" style={{ background: C.brick, color: C.lime }}>
              {holds.length} held
            </span>
          ) : null}
          <Press ref={compareBtn} onClick={() => setCompareOpen(true)} disabled={!compare.length} className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 disabled:opacity-50" style={{ borderColor: hair }}>
            Compare <Bump value={compare.length} />
          </Press>
        </div>
      </div>

      <Screen id={project ? `project-${project.id}` : "home"} dir={project ? 1 : -1}>
        {project ? ProjectView(project) : Home}
      </Screen>

      {/* Unit sheet */}
      <Sheet open={!!open} onClose={() => setOpen(null)} label={open ? `Unit ${open.id}` : ""} style={{ background: C.lime, color: C.basalt }} className="@3xl:max-w-2xl">
        {open ? (
          <Screen id={mode}>
            {mode === "unit" ? UnitView(open) : mode === "reserve" ? ReserveView(open) : mode === "held" ? HeldView(open) : mode === "viewing" ? ViewingView(open) : BookedView(open)}
          </Screen>
        ) : null}
      </Sheet>

      {/* Compare sheet */}
      <Sheet open={compareOpen && compared.length > 0} onClose={() => setCompareOpen(false)} label="Compare units" style={{ background: C.lime, color: C.basalt }} className="@3xl:max-w-3xl">
        <div className="p-5 pt-2">
          <h2 className="text-[2rem] leading-none" style={serif}>
            Compare units
          </h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[26rem] text-[0.85rem]">
              <thead>
                <tr>
                  <th className="w-28" />
                  {compared.map((u) => (
                    <th key={`${u.project}${u.id}`} className="px-2 pb-2 text-start align-bottom font-normal">
                      <span className="block text-[0.75rem]" style={{ color: C.mute }}>
                        {projects.find((p) => p.id === u.project)?.name}
                      </span>
                      <span className="block text-[1.2rem] leading-tight" style={serif}>
                        {u.id}
                      </span>
                      <button type="button" onClick={() => setCompare((c) => c.filter((x) => x !== `${u.project}:${u.id}`))} className="text-[0.75rem] underline" style={{ color: C.brick }}>
                        Remove
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[
                  ["Price", (u: Unit) => egpShort(u.price)],
                  ["Monthly · 10%, 8 yrs", (u: Unit) => egp(installment(u.price, 10, 8, "month"))],
                  ["Area", (u: Unit) => `${u.size} m²`],
                  ["Bedrooms", (u: Unit) => String(u.beds)],
                  ["Floor", (u: Unit) => String(u.floor)],
                  ["View", (u: Unit) => u.view],
                  ["Status", (u: Unit) => (held(u) ? "Held for you" : statusLabel[statusOf(u)])],
                ].map(([label, get]) => (
                  <tr key={label as string} className="border-t" style={{ borderColor: hair }}>
                    <th className="py-2.5 pe-2 text-start font-normal" style={{ color: C.mute }}>
                      {label as string}
                    </th>
                    {compared.map((u) => (
                      <td key={`${u.project}${u.id}`} className="px-2 py-2.5 font-medium">
                        {(get as (u: Unit) => string)(u)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Sheet>

      {/* Compare tray */}
      <AnimatePresence>
        {compare.length > 0 && !compareOpen && !open ? (
          <motion.div key="tray" className="fixed inset-x-0 bottom-0 z-30 p-3" initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={spring}>
            <Press onClick={() => setCompareOpen(true)} whileHover={{ y: -2 }} className="mx-auto flex w-full max-w-xl items-center justify-between rounded-2xl px-5 py-4 text-[0.95rem] font-medium shadow-xl" style={{ background: C.basalt, color: C.lime }}>
              <span>
                Compare <Bump value={compare.length} /> unit{compare.length > 1 ? "s" : ""}
              </span>
              <span className="text-[0.82rem] opacity-80">{compared.map((u) => u.id).join(" · ")}</span>
            </Press>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
};
