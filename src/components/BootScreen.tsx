"use client";

import React, { useEffect, useState } from "react";
import { VetoMark } from "./VetoMark";

export function BootScreen() {
  const [phase, setPhase] = useState<"show" | "fade" | "gone">("show");

  useEffect(() => {
    const t1 = setTimeout(() => setPhase("fade"), 440);
    const t2 = setTimeout(() => setPhase("gone"), 700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (phase === "gone") return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-paper transition-opacity duration-250 ${
        phase === "fade" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <div className="flex flex-col items-center gap-4">
        <VetoMark size={48} />
        <div className="flex flex-col items-center gap-1">
          <span className="text-lg font-bold tracking-[-0.03em] text-ink">
            VETO
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-graphite">
            Initializing SMT Proof Gate
          </span>
        </div>
        <div className="h-[2px] w-40 overflow-hidden bg-rule">
          <div className="h-full w-full bg-vermilion animate-veto-boot" />
        </div>
      </div>
    </div>
  );
}
