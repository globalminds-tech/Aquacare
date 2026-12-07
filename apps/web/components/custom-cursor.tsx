"use client";

import * as React from "react";

const INTERACTIVE_SELECTOR = 'a, button, [role="button"], input[type="submit"], input[type="button"]';

export function CustomCursor() {
  const dotRef = React.useRef<HTMLDivElement | null>(null);
  const outlineRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    if (
      window.matchMedia("(hover: none), (pointer: coarse), (prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const dot = dotRef.current;
    const outline = outlineRef.current;
    if (!dot || !outline) return;

    let mouseX = -100;
    let mouseY = -100;
    let dotX = -100;
    let dotY = -100;
    let outlineX = -100;
    let outlineY = -100;
    let visible = false;
    let hovering = false;
    let dotScale = 1;
    let outlineScale = 1;
    let rafId = 0;

    function tick() {
      dotX += (mouseX - dotX) * 0.45;
      dotY += (mouseY - dotY) * 0.45;
      outlineX += (mouseX - outlineX) * 0.15;
      outlineY += (mouseY - outlineY) * 0.15;

      const targetDotScale = hovering ? 0.8 : 1;
      const targetOutlineScale = hovering ? 2.4 : 1;
      dotScale += (targetDotScale - dotScale) * 0.2;
      outlineScale += (targetOutlineScale - outlineScale) * 0.2;

      if (dot && outline) {
        dot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%) scale(${dotScale})`;
        outline.style.transform = `translate3d(${outlineX}px, ${outlineY}px, 0) translate(-50%, -50%) scale(${outlineScale})`;
      }

      rafId = window.requestAnimationFrame(tick);
    }

    function onMouseMove(e: MouseEvent) {
      mouseX = e.clientX;
      mouseY = e.clientY;
      if (!visible && dot && outline) {
        visible = true;
        dotX = mouseX;
        dotY = mouseY;
        outlineX = mouseX;
        outlineY = mouseY;
        dot.style.opacity = "1";
        outline.style.opacity = "0.8";
      }
    }

    function onMouseOver(e: MouseEvent) {
      const target = e.target as Element | null;
      const isInteractive = Boolean(target?.closest(INTERACTIVE_SELECTOR));
      if (isInteractive !== hovering) {
        hovering = isInteractive;
        outline?.setAttribute("data-hover", hovering ? "true" : "false");
      }
    }

    function onMouseLeaveWindow() {
      visible = false;
      hovering = false;
      if (dot && outline) {
        dot.style.opacity = "0";
        outline.style.opacity = "0";
        outline.setAttribute("data-hover", "false");
      }
    }

    dot.style.opacity = "0";
    outline.style.opacity = "0";
    rafId = window.requestAnimationFrame(tick);

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseover", onMouseOver, { passive: true });
    document.documentElement.addEventListener("mouseleave", onMouseLeaveWindow);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseover", onMouseOver);
      document.documentElement.removeEventListener("mouseleave", onMouseLeaveWindow);
    };
  }, []);

  return (
    <>
      <div ref={dotRef} className="dk-cursor" aria-hidden="true" />
      <div ref={outlineRef} className="dk-cursor-outline" aria-hidden="true" />
    </>
  );
}
