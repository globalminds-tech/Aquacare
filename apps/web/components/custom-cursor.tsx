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

const BASE_CURSOR_STYLE: React.CSSProperties = {
  position: "fixed",
  top: 0,
  left: 0,
  pointerEvents: "none",
  zIndex: 9999,
  willChange: "transform",
};

/**
 * Zero-rerender dot + trailing ring cursor driven purely by refs.
 */
export function CustomCursor({
  color = "#0a12a1",
  accent = "#0ea5e9",
  ease = 0.6,
}: {
  color?: string;
  accent?: string;
  ease?: number;
}) {
  const dotRef = React.useRef<HTMLDivElement>(null);
  const ringRef = React.useRef<HTMLDivElement>(null);
  const ringInnerRef = React.useRef<HTMLSpanElement>(null);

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
    let isHover = false;
    let isDown = false;
    let hoverText = "";
    const k = reduce ? 1 : ease;

    if (dotRef.current) {
      dotRef.current.style.transform = "translate3d(-100px,-100px,0)";
    }
    if (ringRef.current) {
      ringRef.current.style.transform = "translate3d(-100px,-100px,0)";
    }

    const syncRingAppearance = () => {
      const inner = ringInnerRef.current;
      if (!inner) return;
      const scale = isHover ? 72 / 44 : isDown ? 32 / 44 : 1;
      inner.style.transform = `translate(-50%, -50%) scale(${scale})`;
      inner.style.borderColor = isHover ? accent : color;
      inner.style.background = isHover ? "rgba(14, 165, 233, 0.14)" : "transparent";
      if (inner.textContent !== hoverText) {
        inner.textContent = hoverText;
      }
    };

    const tick = () => {
      const dx = mx - rx;
      const dy = my - ry;
      rx += dx * k;
      ry += dy * k;

      if (Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25) {
        rx = mx;
        ry = my;
      }

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
      }

      if (rx !== mx || ry !== my) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const ensureLoop = () => {
      if (!raf) {
        raf = requestAnimationFrame(tick);
      }
    };

    const onMove = (e: MouseEvent) => {
      mx = e.clientX;
      my = e.clientY;
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      }
      ensureLoop();
    };

    const onOver = (e: MouseEvent) => {
      const target = e.target instanceof Element ? e.target : null;
      const el = target?.closest<HTMLElement>(
        "a, button, input, textarea, select, [data-cursor]"
      );
      const nextHover = Boolean(el);
      const nextText = el?.dataset.cursorText || "";
      if (nextHover !== isHover || nextText !== hoverText) {
        isHover = nextHover;
        hoverText = nextText;
        syncRingAppearance();
      }
    };

    const onDown = () => {
      if (!isDown) {
        isDown = true;
        syncRingAppearance();
      }
    };

    const onUp = () => {
      if (isDown) {
        isDown = false;
        syncRingAppearance();
      }
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseover", onOver, { passive: true });
    window.addEventListener("mousedown", onDown, { passive: true });
    window.addEventListener("mouseup", onUp, { passive: true });

    return () => {
      if (raf) cancelAnimationFrame(raf);
      document.documentElement.removeAttribute("data-custom-cursor");
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseover", onOver);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
    };
  }, [accent, color, ease, enabled]);

  if (!enabled) return null;

  const circle: React.CSSProperties = {
    display: "grid",
    placeItems: "center",
    borderRadius: "50%",
    transform: "translate(-50%, -50%)",
    transition: "transform .18s ease-out, background .18s, border-color .18s",
  };

  return (
    <>
      <div ref={dotRef} style={BASE_CURSOR_STYLE} aria-hidden="true">
        <span style={{ ...circle, width: 8, height: 8, background: color }} />
      </div>
      <div ref={ringRef} style={BASE_CURSOR_STYLE} aria-hidden="true">
        <span
          ref={ringInnerRef}
          style={{
            ...circle,
            width: 44,
            height: 44,
            border: `2px solid ${color}`,
            background: "transparent",
            fontSize: 12,
            fontWeight: 700,
            color: accent,
          }}
        />
      </div>
    </>
  );
}

export default CustomCursor;
