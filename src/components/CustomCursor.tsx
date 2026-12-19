"use client";

import React, { useEffect, useRef, useState } from "react";

export function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [interactive, setInteractive] = useState(false);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    if (!finePointer) return;

    document.body.classList.add("veto-custom-cursor");

    const onMove = (e: MouseEvent) => {
      setVisible(true);
      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }
      const target = e.target as HTMLElement | null;
      const isControl = Boolean(
        target?.closest("a, button, input, textarea, select, [role='button']")
      );
      setInteractive(isControl);
    };

    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);
    const onLeave = () => setVisible(false);

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    document.addEventListener("mouseleave", onLeave);

    return () => {
      document.body.classList.remove("veto-custom-cursor");
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      ref={cursorRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[9999] -ml-[7px] -mt-[7px] will-change-transform"
    >
      {/* Precision architectural diamond + crosshair */}
      <div
        className={`relative flex h-[14px] w-[14px] items-center justify-center transition-transform duration-100 ${
          pressed ? "scale-75" : interactive ? "scale-125" : "scale-100"
        }`}
      >
        <span
          className={`block h-[8px] w-[8px] rotate-45 border transition-colors duration-100 ${
            interactive
              ? "border-vermilion bg-vermilion/85"
              : "border-ink bg-paper"
          }`}
        />
        <span className="absolute h-[14px] w-[1px] bg-ink/40" />
        <span className="absolute h-[1px] w-[14px] bg-ink/40" />
      </div>
    </div>
  );
}
