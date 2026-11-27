import { egp, egpShort, installment, projects, unitsOf, type Status } from "@/components/demos/maskan-units";
import { BrowserFrame, PhoneFrame, StatusBar } from "../frames";

const C = { lime: "#EDE7DC", sand: "#C9B79A", basalt: "#1C1A16", brick: "#9A4A2F", palm: "#3E5B45", mute: "#5E5547", card: "#FBF8F2" };
const serif = { fontFamily: "var(--font-instrument-serif, ui-serif), Georgia, serif" };
const sans = { fontFamily: "var(--font-inter, var(--font-geist)), system-ui, sans-serif" };

const look: Record<Status, { bg: string; fg: string; border?: string; label: string }> = {
  available: { bg: C.palm, fg: C.lime, label: "Available" },
  reserved: { bg: C.sand, fg: C.basalt, label: "Reserved" },
  sold: { bg: "rgb(28 26 22 / 0.12)", fg: "rgb(28 26 22 / 0.45)", label: "Sold" },
  soon: { bg: "transparent", fg: C.brick, border: `0.12em dashed ${C.brick}`, label: "Launching soon" },
};

const basalt = projects[0];
const tower = basalt.buildings[1];
const units = unitsOf(basalt).filter((u) => u.building === tower.id);

/** Desktop: a project page with the live building, legend and filters. Same data as the demo. */
export const MaskanDesktop = () => {
  const counts = (["available", "reserved", "sold", "soon"] as Status[]).map((s) => [s, units.filter((u) => u.status === s).length] as const);
  return (
    <BrowserFrame url="maskan.homes/basalt-residence" tone="light">
      <div className="min-h-[50em] w-[80em]" style={{ background: C.lime, color: C.basalt, ...sans }}>
        <div className="flex items-center justify-between border-b px-[2.4em] py-[1.2em]" style={{ borderColor: "rgb(28 26 22 / 0.12)" }}>
          <span className="text-[2em] italic" style={serif}>
            Maskan
          </span>
          <span className="rounded-full border px-[1em] py-[0.45em] text-[0.85em]" style={{ borderColor: "rgb(28 26 22 / 0.2)" }}>
            Compare 2
          </span>
        </div>

        <div className="grid grid-cols-[1fr_1.25fr] gap-[2.4em] px-[2.4em] py-[2em]">
          <div>
            <p className="text-[0.85em]" style={{ color: C.mute }}>
              {basalt.area} · Delivery {basalt.delivery}
            </p>
            <h3 className="mt-[0.2em] text-[3.6em] leading-[0.95]" style={serif}>
              {basalt.name}
            </h3>
            <p className="mt-[0.8em] text-[0.95em] leading-relaxed" style={{ color: C.mute }}>
              {basalt.tagline}
            </p>
            <div className="mt-[0.9em] flex flex-wrap gap-[0.4em] text-[0.78em]">
              {basalt.amenities.map((a) => (
                <span key={a} className="rounded-full border px-[0.9em] py-[0.35em]" style={{ borderColor: "rgb(28 26 22 / 0.2)" }}>
                  {a}
                </span>
              ))}
            </div>
            <div className="mt-[1.2em] inline-flex gap-[0.3em] rounded-full border p-[0.3em] text-[0.85em]" style={{ borderColor: "rgb(28 26 22 / 0.2)" }}>
              <span className="px-[1em] py-[0.35em]">Tower A</span>
              <span className="rounded-full px-[1em] py-[0.35em]" style={{ background: C.basalt, color: C.lime }}>
                Tower B
              </span>
            </div>
            <div className="mt-[1.2em] grid grid-cols-2 gap-[0.5em] text-[0.85em]">
              {counts.map(([s, n]) => (
                <div key={s} className="flex items-center gap-[0.5em] rounded-[0.7em] px-[0.8em] py-[0.55em]" style={{ background: C.card }}>
                  <span className="size-[0.9em] rounded-[0.2em]" style={{ background: look[s].bg, border: look[s].border }} />
                  {look[s].label}
                  <strong className="ms-auto">{n}</strong>
                </div>
              ))}
            </div>
            <div className="mt-[1em] flex gap-[0.4em] text-[0.8em]">
              {["Available only", "Any beds", "2 bed", "3 bed"].map((f, i) => (
                <span key={f} className="rounded-full border px-[0.9em] py-[0.4em]" style={i === 0 ? { background: C.palm, color: C.lime, borderColor: C.palm } : { borderColor: "rgb(28 26 22 / 0.2)" }}>
                  {f}
                </span>
              ))}
            </div>
            <p className="mt-[0.8em] text-[0.85em]" style={{ color: C.mute }}>
              {units.length} of {units.length} units match
            </p>
            <p className="mt-[1em] rounded-[0.7em] px-[0.8em] py-[0.6em] text-[0.8em]" style={{ border: look.soon.border, color: C.brick }}>
              Floors {tower.launch?.fromFloor}–{tower.floors} launch in {tower.launch?.when}. Tap a dashed unit to get notified.
            </p>
          </div>

          <div className="rounded-[1.4em] p-[1em]" style={{ background: C.card }}>
            <div className="mx-auto h-[0.8em] w-2/3 rounded-t-[0.5em]" style={{ background: C.sand }} />
            <div className="grid gap-[0.35em] rounded-[0.8em] border p-[0.5em]" style={{ borderColor: "rgb(28 26 22 / 0.15)", background: C.lime }}>
              {Array.from({ length: tower.floors }, (_, i) => tower.floors - i).map((f) => (
                <div key={f} className="grid items-center gap-[0.35em]" style={{ gridTemplateColumns: `2em repeat(${tower.perFloor}, minmax(0, 1fr))` }}>
                  <span className="text-center text-[0.65em]" style={{ color: C.mute }}>
                    F{f}
                  </span>
                  {units
                    .filter((u) => u.floor === f)
                    .sort((a, z) => a.pos - z.pos)
                    .map((u) => (
                      <span
                        key={u.id}
                        className="flex h-[4.6em] flex-col items-center justify-center rounded-[0.5em] text-[0.68em] leading-tight"
                        style={{ background: u.id === "B-0503" ? C.brick : look[u.status].bg, color: u.id === "B-0503" ? C.lime : look[u.status].fg, border: look[u.status].border, textDecoration: u.status === "sold" ? "line-through" : undefined }}
                      >
                        <strong>{u.id.split("-")[1]}</strong>
                        {u.beds}BR
                      </span>
                    ))}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="mx-[2.4em] mb-[2em] flex items-center justify-between rounded-[1em] px-[1.4em] py-[1em] text-[0.95em]" style={{ background: C.basalt, color: C.lime }}>
          <span>Compare 2 units</span>
          <span className="text-[0.85em] opacity-80">B-0503 · A-0402</span>
        </div>
      </div>
    </BrowserFrame>
  );
};

/** Mobile: one unit, its floor plan and the payment plan. */
export const MaskanMobile = () => {
  const u = units.find((x) => x.plan === "A" && x.status === "available") ?? units[0];
  return (
    <PhoneFrame>
      <div className="min-h-[52em] w-[24em]" style={{ background: C.lime, color: C.basalt, ...sans }}>
        <StatusBar color={C.basalt} />
        <div className="px-[1.3em] pt-[0.8em]">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[0.72em]" style={{ color: C.mute }}>
                {basalt.name} · {tower.name} · Floor {u.floor}
              </p>
              <p className="mt-[0.2em] text-[1.9em] leading-none" style={serif}>
                Unit {u.id}
              </p>
            </div>
            <span className="rounded-full px-[0.8em] py-[0.3em] text-[0.68em] font-semibold" style={{ background: C.palm, color: C.lime }}>
              Available
            </span>
          </div>
          <svg viewBox="-2 -2 124 84" className="mt-[0.9em] w-full rounded-[0.8em] bg-white p-[0.4em]" aria-hidden>
            {[
              ["Living", 0, 0, 62, 48],
              ["Kitchen", 62, 0, 28, 24],
              ["Master", 90, 0, 30, 42],
              ["Bed 2", 62, 24, 28, 30],
              ["Bath", 90, 42, 30, 14],
              ["Bed 3", 0, 48, 40, 32],
              ["Bath", 40, 48, 22, 16],
              ["Entry", 40, 64, 22, 16],
              ["Balcony", 62, 54, 58, 26],
            ].map(([label, x, y, w, h], i) => (
              <g key={i}>
                <rect x={x as number} y={y as number} width={w as number} height={h as number} fill={label === "Balcony" ? "#E4EDE6" : C.card} stroke={C.basalt} strokeWidth="0.8" />
                <text x={(x as number) + (w as number) / 2} y={(y as number) + (h as number) / 2 + 1.4} textAnchor="middle" fontSize="4" fill={C.mute}>
                  {label}
                </text>
              </g>
            ))}
          </svg>
          <div className="mt-[0.7em] grid grid-cols-3 gap-[0.4em] text-center text-[0.72em]">
            {[`${u.beds} beds`, `${u.size} m²`, `${u.view} view`, `${u.baths} baths`, `Layout ${u.plan}`, basalt.delivery].map((s) => (
              <span key={s} className="rounded-[0.6em] bg-white py-[0.6em]">
                {s}
              </span>
            ))}
          </div>
          <div className="mt-[0.9em] rounded-[1em] p-[1em]" style={{ background: C.basalt, color: C.lime }}>
            <p className="text-[0.7em] opacity-80">Payment plan · 10% down · 8 years</p>
            <div className="mt-[0.5em] grid grid-cols-4 gap-[0.3em] text-center text-[0.7em]">
              {["10%", "15%", "20%", "30%"].map((d, i) => (
                <span key={d} className="rounded-[0.5em] py-[0.4em]" style={i === 0 ? { background: C.sand, color: C.basalt } : { background: "rgb(237 231 220 / 0.08)" }}>
                  {d}
                </span>
              ))}
            </div>
            <p className="mt-[0.7em] text-[1.7em] leading-none" style={serif}>
              {egp(installment(u.price, 10, 8, "month"))}
              <span className="text-[0.45em]"> / month</span>
            </p>
            <p className="mt-[0.3em] text-[0.62em] opacity-70">Price {egpShort(u.price)}</p>
          </div>
          <div className="mt-[0.9em] rounded-[0.9em] py-[0.9em] text-center text-[0.85em] font-semibold" style={{ background: C.brick, color: C.lime }}>
            Hold this unit for 48 hours
          </div>
          <div className="mt-[0.5em] mb-[1.8em] grid grid-cols-2 gap-[0.5em] text-center text-[0.78em]">
            <span className="rounded-[0.9em] border py-[0.8em]" style={{ borderColor: "rgb(28 26 22 / 0.2)" }}>
              Book a viewing
            </span>
            <span className="rounded-[0.9em] border py-[0.8em]" style={{ borderColor: "rgb(28 26 22 / 0.2)" }}>
              + Compare
            </span>
          </div>
        </div>
      </div>
    </PhoneFrame>
  );
};
