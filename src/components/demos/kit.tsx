"use client";

import {
  animate,
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
  useSpring,
  useTransform,
  type HTMLMotionProps,
  type Variants,
} from "framer-motion";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

/**
 * Motion kit shared by every live demo: one feel for screen changes, lists, sheets, toasts,
 * presses, counters, loading and "added to cart" moments. Everything respects reduced motion
 * (MotionConfig reducedMotion="user" in DemoMotion, plus explicit checks for DOM-driven effects).
 */

export const ease = [0.16, 1, 0.3, 1] as const;
export const spring = { type: "spring", stiffness: 420, damping: 34, mass: 0.9 } as const;
const softSpring = { type: "spring", stiffness: 260, damping: 30 } as const;

const prefersReduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Wrap a demo once: reduced motion is honoured and every animation shares the same default curve. */
export const DemoMotion = ({ children }: { children: ReactNode }) => (
  <MotionConfig reducedMotion="user" transition={{ duration: 0.45, ease }}>
    {children}
  </MotionConfig>
);

/* ---------- Screens ---------- */

type Dir = { dir: number; rtl: boolean };
const screenVariants: Variants = {
  enter: ({ dir, rtl }: Dir) => ({ opacity: 0, x: 28 * dir * (rtl ? -1 : 1) }),
  center: { opacity: 1, x: 0, transition: { duration: 0.5, ease } },
  exit: ({ dir, rtl }: Dir) => ({ opacity: 0, x: -20 * dir * (rtl ? -1 : 1), transition: { duration: 0.2, ease } }),
};

/**
 * Swaps whole views (shop → product → checkout). `id` changes trigger the transition; `dir` is 1 when
 * going deeper and -1 when going back, mirrored automatically in right-to-left layouts.
 */
export const Screen = ({ id, dir = 1, rtl = false, className, children }: { id: string; dir?: number; rtl?: boolean; className?: string; children: ReactNode }) => (
  <AnimatePresence mode="wait" initial={false} custom={{ dir, rtl }}>
    <motion.div key={id} custom={{ dir, rtl }} variants={screenVariants} initial="enter" animate="center" exit="exit" className={className}>
      {children}
    </motion.div>
  </AnimatePresence>
);

/* ---------- Lists ---------- */

const listVariants: Variants = { hidden: {}, show: (gap: number) => ({ transition: { staggerChildren: gap } }) };
const itemVariants: Variants = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: softSpring } };

type StaggerTag = "div" | "ul" | "ol" | "section";
const staggerTags = { div: motion.div, ul: motion.ul, ol: motion.ol, section: motion.section };

/** A list whose items rise in one after another. Re-key it (e.g. on filter change) to replay. */
export const Stagger = ({ as = "div", gap = 0.05, className, style, children }: { as?: StaggerTag; gap?: number; className?: string; style?: CSSProperties; children: ReactNode }) => {
  const Tag = staggerTags[as];
  return (
    <Tag variants={listVariants} custom={gap} initial="hidden" animate="show" className={className} style={style}>
      {children}
    </Tag>
  );
};

const itemTags = { div: motion.div, li: motion.li, article: motion.article };

/** One item inside <Stagger>. `layout` lets it slide into place when the list reorders or filters. */
export const StaggerItem = ({ as = "div", layout = false, className, style, children }: { as?: "div" | "li" | "article"; layout?: boolean; className?: string; style?: CSSProperties; children: ReactNode }) => {
  const Tag = itemTags[as];
  return (
    <Tag variants={itemVariants} layout={layout ? "position" : undefined} className={className} style={style}>
      {children}
    </Tag>
  );
};

/* ---------- Press ---------- */

/** A button that gives under the finger and lifts slightly on hover. Same props as a motion.button. */
export const Press = ({ whileTap = { scale: 0.96 }, whileHover = { y: -1 }, transition = spring, type = "button", ...props }: HTMLMotionProps<"button">) => (
  <motion.button type={type} whileTap={whileTap} whileHover={whileHover} transition={transition} {...props} />
);

/** Pops whenever `value` changes: cart counts, badges, totals. */
export const Bump = ({ value, className, style, children }: { value: string | number; className?: string; style?: CSSProperties; children?: ReactNode }) => (
  <motion.span key={value} initial={{ scale: 1.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 18 }} className={className} style={{ display: "inline-block", ...style }}>
    {children ?? value}
  </motion.span>
);

/* ---------- Numbers ---------- */

const defaultFormat = (n: number) => Math.round(n).toLocaleString("en-US");

/** A number that glides to its new value. Pass `from` to count up on first render. */
export const AnimatedNumber = ({ value, from, format = defaultFormat, className }: { value: number; from?: number; format?: (n: number) => string; className?: string }) => {
  const reduce = useReducedMotion();
  const mv = useSpring(from ?? value, { stiffness: 170, damping: 26, restDelta: 0.5 });
  const text = useTransform(mv, (v) => format(v));
  useEffect(() => {
    if (reduce) mv.jump(value);
    else mv.set(value);
  }, [mv, value, reduce]);
  return <motion.span className={className}>{text}</motion.span>;
};

/* ---------- Loading ---------- */

/** True after a short, believable delay: lets a screen show its skeleton first. */
export const useFakeLoad = (ms = 650) => {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), prefersReduced() ? 0 : ms);
    return () => window.clearTimeout(t);
  }, [ms]);
  return ready;
};

/** Placeholder block in the shape of the content that is coming. Colour comes from the parent's text colour. */
export const Skeleton = ({ className, style }: { className?: string; style?: CSSProperties }) => (
  <span aria-hidden className={`block rounded-md bg-current opacity-10 motion-safe:animate-pulse ${className ?? ""}`} style={style} />
);

/* ---------- Sheets ---------- */

type SheetProps = {
  open: boolean;
  onClose: () => void;
  label: string;
  /** "bottom" slides up (phones, item details); "end" slides in from the right (left in RTL). */
  side?: "bottom" | "end";
  rtl?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
};

/**
 * Modal sheet with a backdrop. Closes on backdrop tap, Escape, or (bottom sheets) a downward drag.
 * Positioned like the demos' own overlays, so inside the phone preview it stays inside the phone.
 */
export const Sheet = ({ open, onClose, label, side = "bottom", rtl = false, className, style, children }: SheetProps) => {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  // Focus the sheet once, when it opens. Depending on `onClose` (a new function every render) would
  // re-run this on each keystroke and pull focus out of the field being typed in, closing the phone keyboard.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close.current();
    window.addEventListener("keydown", onKey);
    panel.current?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const hidden = side === "bottom" ? { y: "100%" } : { x: rtl ? "-100%" : "100%" };
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className={`fixed inset-x-0 bottom-0 top-[var(--demo-top,0px)] z-50 flex ${side === "bottom" ? "items-end justify-center" : "justify-end"}`}
          initial={{ opacity: 1 }}
          exit={{ opacity: 1 }}
        >
          <motion.div aria-hidden className="absolute inset-0 bg-black/45" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={label}
            tabIndex={-1}
            className={`relative outline-none ${side === "bottom" ? "max-h-[88%] w-full max-w-xl overflow-y-auto rounded-t-3xl" : "h-full w-[min(26rem,92%)] overflow-y-auto"} ${className ?? ""}`}
            style={style}
            initial={hidden}
            animate={{ x: 0, y: 0 }}
            exit={hidden}
            transition={spring}
            drag={side === "bottom" ? "y" : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 110 || info.velocity.y > 600) onClose();
            }}
          >
            {side === "bottom" ? <span aria-hidden className="mx-auto mt-3 block h-1.5 w-10 rounded-full bg-current opacity-20" /> : null}
            {children}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
};

/* ---------- Toasts ---------- */

type Toast = { id: number; text: string; icon?: ReactNode; style?: CSSProperties };
const ToastContext = createContext<(t: Omit<Toast, "id">) => void>(() => {});

/** Lets anything inside a demo call `toast({ text })`. Rendered inside the demo, so it shows inside the phone preview too. */
export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<Toast[]>([]);
  const seq = useRef(0);
  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = ++seq.current;
    setItems((list) => [...list.slice(-2), { ...t, id }]);
    window.setTimeout(() => setItems((list) => list.filter((x) => x.id !== id)), 3200);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-[70] flex flex-col items-center gap-2 p-4">
        <AnimatePresence initial={false}>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 24, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96, transition: { duration: 0.2 } }}
              transition={spring}
              className="pointer-events-auto flex items-center gap-2.5 rounded-full bg-[#141414] px-4 py-2.5 text-[0.9rem] font-medium text-white shadow-[0_12px_30px_-10px_rgb(0_0_0/0.5)]"
              style={t.style}
            >
              {t.icon}
              {t.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);

/* ---------- Fly to target ---------- */

/**
 * "Added to cart" moment: a dot (or label) flies in an arc from the tapped element to the target
 * (cart button, bag icon) and resolves when it lands, so the caller can bump the badge.
 * Drawn on <body> in page coordinates, so it works the same inside the phone preview. `from` can be a
 * rect saved earlier, for when the tapped button disappears (a sheet closing) before the flight starts.
 */
export const flyTo = (from: Element | DOMRect | null, to: Element | null, { color = "#141414", label = "" }: { color?: string; label?: string } = {}) => {
  if (!from || !to || prefersReduced()) return Promise.resolve();
  const a = from instanceof DOMRect ? from : from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  const size = 34;
  const ghost = document.createElement("div");
  Object.assign(ghost.style, {
    position: "fixed",
    left: `${a.left + a.width / 2 - size / 2}px`,
    top: `${a.top + a.height / 2 - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: "999px",
    background: color,
    color: "#fff",
    display: "grid",
    placeItems: "center",
    font: "600 13px/1 system-ui, sans-serif",
    zIndex: "9999",
    pointerEvents: "none",
  } satisfies Partial<CSSStyleDeclaration>);
  ghost.textContent = label;
  document.body.appendChild(ghost);
  const dx = b.left + b.width / 2 - (a.left + a.width / 2);
  const dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const duration = 0.7;
  return Promise.all([
    animate(ghost, { x: dx }, { duration, ease: [0.3, 0, 0.6, 1] }),
    animate(ghost, { y: [0, Math.min(-60, dy * 0.3), dy] }, { duration, ease: "easeIn", times: [0, 0.35, 1] }),
    animate(ghost, { scale: [1, 1.15, 0.35], opacity: [1, 1, 0.7] }, { duration }),
  ]).then(() => ghost.remove());
};
