"use client";

import React, { useState } from "react";
import { ArrowUpRight, Check, Copy } from "lucide-react";
import { VETO_CA, VETO_PUMP_URL } from "@/lib/token";

const SHORT_CA = `${VETO_CA.slice(0, 6)}…${VETO_CA.slice(-6)}`;

export function CaPill({
  variant = "strip",
  className = "",
}: {
  variant?: "strip" | "footer";
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = () => {
    const done = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    };
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(VETO_CA).then(done, done);
    } else {
      done();
    }
  };

  return (
    <div
      className={`flex min-w-0 max-w-full items-center gap-2 ${
        variant === "footer" ? "flex-wrap" : ""
      } ${className}`}
    >
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Contract address copied" : "Copy official Veto contract address"}
        title="Click to copy the official contract address"
        className="group inline-flex min-w-0 max-w-full items-center gap-2 border border-rule bg-parchment px-2.5 py-1.5 text-left transition hover:border-ink"
      >
        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.16em] text-vermilion">
          Official CA
        </span>
        <span aria-hidden className="h-3 w-px shrink-0 bg-rule" />
        <span className="min-w-0 truncate font-mono text-[11px] text-ink sm:hidden">
          {SHORT_CA}
        </span>
        <span className="hidden min-w-0 truncate font-mono text-[11px] text-ink sm:inline">
          {VETO_CA}
        </span>
        <span
          className={`inline-flex shrink-0 items-center gap-1 font-mono text-[10px] uppercase tracking-[0.1em] ${
            copied ? "text-proof" : "text-graphite group-hover:text-ink"
          }`}
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </span>
      </button>

      <a
        href={VETO_PUMP_URL}
        target="_blank"
        rel="noreferrer"
        className="inline-flex shrink-0 items-center gap-0.5 text-[11px] text-graphite underline decoration-rule underline-offset-4 transition hover:text-ink hover:decoration-ink"
      >
        pump.fun
        <ArrowUpRight className="h-3 w-3" />
      </a>
      <span className="sr-only" aria-live="polite">
        {copied ? "Copied" : ""}
      </span>
    </div>
  );
}
