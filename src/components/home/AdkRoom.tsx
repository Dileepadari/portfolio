/**
 * The top of the home page: a room with the ADK shape in it, that visitors can
 * turn. The canvas fills the whole header; the text sits on top of it.
 *
 * @module home
 */

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useTheme } from "@/providers/ThemeProvider";
import { DARK_ROOM, LIGHT_ROOM, paintRoom, type View } from "./solid";

const VIEWS = {
  all: { label: "All of me", yaw: 45, pitch: 34 },
  a: { label: "A", yaw: 90, pitch: 0 },
  d: { label: "D", yaw: 0, pitch: 0 },
  k: { label: "K", yaw: 0, pitch: 90 },
} as const;
type Side = keyof typeof VIEWS;

/** How many degrees from a letter still counts as looking at it. */
const NEAR = 14;

const clamp = (v: number) => Math.min(90, Math.max(0, v));

export function AdkRoom({
  header,
  children,
  meanings,
}: {
  header: ReactNode;
  children: ReactNode;
  meanings: { a: string; d: string; k: string };
}) {
  const { resolvedTheme } = useTheme();
  const canvas = useRef<HTMLCanvasElement>(null);
  const slot = useRef<HTMLDivElement>(null);
  const view = useRef<View>({ yaw: VIEWS.all.yaw, pitch: VIEWS.all.pitch });
  const frame = useRef(0);
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hold = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const [side, setSide] = useState<Side>("all");

  const draw = useCallback((fine = false) => {
    clearTimeout(rest.current);
    const cv = canvas.current;
    const el = slot.current;
    if (!cv || !el) return;
    // Coarse while it moves, then once properly when it has stopped.
    if (!fine) rest.current = setTimeout(() => draw(true), 160);
    const box = cv.getBoundingClientRect();
    const at = el.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(box.width * dpr);
    const h = Math.round(box.height * dpr);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    paintRoom(
      cv,
      view.current,
      {
        cx: (at.left + at.width / 2 - box.left) * dpr,
        cy: (at.top + at.height / 2 - box.top) * dpr,
        size: at.width * dpr * 0.36,
      },
      resolvedTheme === "dark" ? DARK_ROOM : LIGHT_ROOM,
      fine,
    );
  }, [resolvedTheme]);

  useEffect(() => {
    draw();
    const cv = canvas.current;
    if (!cv || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(() => draw());
    watch.observe(cv);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(frame.current);
      clearTimeout(rest.current);
    };
  }, [draw]);

  const turnTo = (next: Side) => {
    setSide(next);
    cancelAnimationFrame(frame.current);
    const from = { ...view.current };
    const to = VIEWS[next];
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    const step = (now: number) => {
      const t = calm ? 1 : Math.min(1, Math.max(0, (now - start) / 900));
      const e = 1 - (1 - t) ** 3;
      view.current = { yaw: from.yaw + (to.yaw - from.yaw) * e, pitch: from.pitch + (to.pitch - from.pitch) * e };
      draw();
      if (t < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  /** Let go close to a letter and it settles there. Anywhere else it stays put. */
  const letGo = () => {
    if (!hold.current) return;
    hold.current = null;
    const { yaw, pitch } = view.current;
    const near = (Object.keys(VIEWS) as Side[]).find((k) =>
      k !== "all" && Math.abs(VIEWS[k].pitch - pitch) < NEAR && (k === "k" || Math.abs(VIEWS[k].yaw - yaw) < NEAR));
    if (near) turnTo(near);
    else setSide("all");
  };

  const caption = {
    all: "ADK, cut from one solid shape. Drag it around, or pick a letter to look from its side.",
    a: `A is for ask. ${meanings.a}`,
    d: `D is for design. ${meanings.d}`,
    k: `K is for keep. ${meanings.k}`,
  }[side];

  return (
    <div className="pf-room">
      <canvas ref={canvas} aria-hidden="true" className="pf-room-canvas" style={{ position: "absolute", inset: 0 }} />
      {header}
      <div className="pf-wrap pf-room-body">
        {children}
        <div className="pf-turn">
          <div
            ref={slot}
            role="img"
            aria-label="One solid shape in the corner of a room. It reads A from one side, D from the next and K from above."
            className="pf-turn-slot"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              cancelAnimationFrame(frame.current);
              hold.current = { x: e.clientX, y: e.clientY, ...view.current };
            }}
            onPointerMove={(e) => {
              const h = hold.current;
              if (!h) return;
              view.current = { yaw: clamp(h.yaw - (e.clientX - h.x) * 0.3), pitch: clamp(h.pitch + (e.clientY - h.y) * 0.3) };
              cancelAnimationFrame(frame.current);
              frame.current = requestAnimationFrame(() => draw());
            }}
            onPointerUp={letGo}
            onPointerCancel={letGo}
          />
          <div className="pf-turn-buttons">
            {(Object.keys(VIEWS) as Side[]).map((k) => (
              <button key={k} type="button" className="pf-pill" aria-pressed={side === k} onClick={() => turnTo(k)}>
                {VIEWS[k].label}
              </button>
            ))}
          </div>
          <p aria-live="polite" className="pf-turn-caption">{caption}</p>
        </div>
      </div>
    </div>
  );
}
