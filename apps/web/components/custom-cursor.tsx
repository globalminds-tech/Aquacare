"use client";

import * as React from "react";

function subscribeFinePointer(callback: () => void) {
  const mql = window.matchMedia("(hover: hover) and (pointer: fine)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getFinePointerSnapshot() {
  return window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}

function getFinePointerServerSnapshot() {
  return false;
}

/**
 * Dot + trailing ring cursor.
 * Usage: render <CustomCursor /> once near the root of your app.
 * Add data-cursor-text="View" to any element to show a label while hovering.
 */
export function CustomCursor({
  color = "#0a12a1",
  accent = "#0ea5e9",
  ease = 0.15,
}: {
  color?: string;
  accent?: string;
  ease?: number;
}) {
  const dotRef = React.useRef<HTMLDivElement>(null);
  const ringRef = React.useRef<HTMLDivElement>(null);
  const [state, setState] = React.useState({ hover: false, down: false, text: "" });
  const enabled = React.useSyncExternalStore(
    subscribeFinePointer,
    getFinePointerSnapshot,
    getFinePointerServerSnapshot
  );

  React.useEffect(() => {
    if (!enabled) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.documentElement.setAttribute("data-custom-cursor", "active");

    let mx = -100;
    let my = -100;
    let rx = -100;
    let ry = -100;
    let raf = 0;
    const k = reduce ? 1 : ease;

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
    };
    const onOver = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      const el = target?.closest<HTMLElement>(
        "a, button, input, textarea, select, [data-cursor]"
      );
      setState((s) => ({
        ...s,
        hover: Boolean(el),
        text: el?.dataset.cursorText || "",
      }));
    };
    const onDown = () => setState((s) => ({ ...s, down: true }));
    const onUp = () => setState((s) => ({ ...s, down: false }));

    const tick = () => {
      rx += (mx - rx) * k;
      ry += (my - ry) * k;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      }
      raf = requestAnimationFrame(tick);
    };
    tick();

    window.addEventListener("mousemove", onMove);
    document.addEventListener("mouseover", onOver);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);

    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.removeAttribute("data-custom-cursor");
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseover", onOver);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
    };
  }, [enabled, ease]);

  if (!enabled) return null;

  const base: React.CSSProperties = {
    position: "fixed",
    top: 0,
    left: 0,
    pointerEvents: "none",
    zIndex: 9999,
    transform: "translate3d(-100px,-100px,0)",
  };
  const circle: React.CSSProperties = {
    display: "grid",
    placeItems: "center",
    borderRadius: "50%",
    transform: "translate(-50%, -50%)",
    transition: "width .25s, height .25s, background .25s, border-color .25s",
  };
  const ringSize = state.hover ? 72 : state.down ? 32 : 44;

  return (
    <>
      <div ref={dotRef} style={base} aria-hidden="true">
        <span style={{ ...circle, width: 8, height: 8, background: color }} />
      </div>
      <div ref={ringRef} style={base} aria-hidden="true">
        <span
          style={{
            ...circle,
            width: ringSize,
            height: ringSize,
            border: `2px solid ${state.hover ? accent : color}`,
            background: state.hover ? "rgba(14, 165, 233, 0.14)" : "transparent",
            fontSize: 12,
            fontWeight: 700,
            color: accent,
          }}
        >
          {state.text}
        </span>
      </div>
    </>
  );
}

export default CustomCursor;
