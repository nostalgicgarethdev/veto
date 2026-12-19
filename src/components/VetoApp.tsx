"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bug,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Cpu,
  Download,
  FileCheck2,
  FileCode2,
  Github,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Wallet,
  XCircle,
} from "lucide-react";
import { compileVeto, verifyCertificateJson } from "@/compiler";
import { VETO_EXAMPLES, VetoExample } from "@/compiler/examples";
import { VetoMark } from "./VetoMark";
import { ConnectedWallet, WalletModal } from "./WalletModal";
import { CaPill } from "./CaPill";

const GITHUB_REPO_URL = "https://github.com/nostalgicgarethdev/veto";

type MainTab = "playground" | "examples" | "compare" | "verify";
type OutputTab = "rust" | "idl" | "cu" | "cert";

const CATEGORY_LABELS: Record<string, string> = {
  signer_check: "SIGNER",
  owner_check: "OWNER",
  pda_seed_check: "PDA",
  no_reinit: "NO-REINIT",
  checked_underflow: "UNDERFLOW",
  checked_overflow: "OVERFLOW",
  non_zero_divisor: "DIV-ZERO",
  invariant_preservation: "INVARIANT",
  ensures_postcondition: "ENSURES",
  rent_solvency: "RENT",
};

export function VetoApp() {
  const [activeTab, setActiveTab] = useState<MainTab>("playground");
  const [selectedExampleId, setSelectedExampleId] = useState<string>(
    VETO_EXAMPLES[0].id
  );
  const [bugInjected, setBugInjected] = useState<boolean>(false);
  const [source, setSource] = useState<string>(VETO_EXAMPLES[0].validSource);
  const [outputTab, setOutputTab] = useState<OutputTab>("rust");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Wallet modal state
  const [walletOpen, setWalletOpen] = useState(false);
  const [connectedWallet, setConnectedWallet] =
    useState<ConnectedWallet | null>(null);

  // Verify tab state
  const [verifyCertInput, setVerifyCertInput] = useState<string>("");
  const [verifySourceInput, setVerifySourceInput] = useState<string>("");

  const currentExample: VetoExample =
    VETO_EXAMPLES.find((e) => e.id === selectedExampleId) ?? VETO_EXAMPLES[0];

  const result = useMemo(() => compileVeto(source), [source]);

  const verifyResult = useMemo(() => {
    if (!verifyCertInput.trim()) return null;
    return verifyCertificateJson(verifyCertInput, verifySourceInput);
  }, [verifyCertInput, verifySourceInput]);

  const handleSelectExample = (ex: VetoExample, withBug = false) => {
    setSelectedExampleId(ex.id);
    setBugInjected(withBug);
    setSource(withBug ? ex.buggySource : ex.validSource);
    setActiveTab("playground");
  };

  const handleToggleBug = () => {
    if (bugInjected) {
      setBugInjected(false);
      setSource(currentExample.validSource);
    } else {
      setBugInjected(true);
      setSource(currentExample.buggySource);
    }
  };

  const handleCopy = (key: string, text: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    }
  };

  const handleDownload = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lineCount = source.split("\n").length;

  const vetoedObligations = result.obligations.filter(
    (o) => o.status === "vetoed"
  );
  const provenObligations = result.obligations.filter(
    (o) => o.status === "proven"
  );

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      {/* Top Architectural Header & Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-ink/15 bg-paper/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          {/* Brand Lockup */}
          <button
            onClick={() => setActiveTab("playground")}
            className="flex shrink-0 items-center gap-2.5 text-left"
          >
            <VetoMark size={30} />
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold tracking-[-0.04em] text-ink">
                VETO
              </span>
              <span className="hidden font-mono text-[11px] uppercase tracking-[0.14em] text-graphite sm:inline">
                .veto · v0.5
              </span>
            </div>
          </button>

          {/* Top Tab Bar (full-width scrollable on mobile, inline on md+) */}
          <nav
            aria-label="Primary navigation"
            className="no-scrollbar order-3 flex w-full items-center gap-1 overflow-x-auto border-t border-rule/80 pt-2 md:order-2 md:w-auto md:border-t-0 md:pt-0"
          >
            {(
              [
                { id: "playground", label: "Playground" },
                { id: "examples", label: "Examples" },
                { id: "compare", label: "Compare" },
                { id: "verify", label: "Verify" },
              ] as { id: MainTab; label: string }[]
            ).map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`shrink-0 px-3.5 py-1.5 text-sm font-medium transition ${
                    active
                      ? "bg-ink text-paper"
                      : "text-graphite hover:bg-stone hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Right Utilities: GitHub + Multi-Wallet */}
          <div className="order-2 flex shrink-0 items-center gap-2 md:order-3">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 border border-rule bg-parchment px-2.5 py-1.5 font-mono text-xs text-ink transition hover:border-ink"
              title="View Veto on GitHub"
            >
              <Github className="h-3.5 w-3.5" />
              <span className="hidden md:inline">GitHub</span>
            </a>

            <button
              onClick={() => setWalletOpen(true)}
              className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs font-medium transition ${
                connectedWallet
                  ? "border-proof bg-proof/10 text-proof"
                  : "border-ink bg-ink text-paper hover:bg-ink/85"
              }`}
            >
              <Wallet className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {connectedWallet
                  ? `${connectedWallet.address.slice(0, 4)}...${connectedWallet.address.slice(-4)}`
                  : "Connect wallet"}
              </span>
              <span className="sm:hidden">
                {connectedWallet ? "Connected" : "Wallet"}
              </span>
            </button>
          </div>
        </div>
        {/* Official contract address strip */}
        <div className="border-t border-rule/80 bg-stone/40">
          <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3 px-4 py-1.5 sm:px-6">
            <CaPill variant="strip" />
            <span className="hidden font-mono text-[10px] uppercase tracking-[0.14em] text-graphite md:inline">
              Solana · Token-2022 · pump.fun
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {/* ================= PLAYGROUND TAB ================= */}
        {activeTab === "playground" && (
          <div className="space-y-6">
            {/* Editorial Hero Band */}
            <section className="grid gap-6 border-b border-ink/15 pb-6 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-8">
                <div className="inline-flex items-center gap-2 border border-ink/20 bg-parchment px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.14em] text-graphite">
                  <span className="h-1.5 w-1.5 bg-vermilion" />
                  Formally Verified Solana Language · Zero Manual Tactics
                </div>
                <h1 className="mt-3 text-3xl font-bold leading-[1.06] tracking-[-0.035em] text-ink sm:text-5xl">
                  Most compilers trust you. Veto doesn&apos;t.
                </h1>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-graphite sm:text-base">
                  Write readable Solana contracts with first-class{" "}
                  <code className="bg-stone px-1.5 py-0.5 font-mono text-xs text-ink">
                    requires
                  </code>
                  ,{" "}
                  <code className="bg-stone px-1.5 py-0.5 font-mono text-xs text-ink">
                    ensures
                  </code>
                  , and{" "}
                  <code className="bg-stone px-1.5 py-0.5 font-mono text-xs text-ink">
                    invariant
                  </code>{" "}
                  clauses. Veto automatically proves every signer check, owner
                  check, arithmetic bound, and solvency law at compile time — or
                  vetoes the build with a concrete counterexample before any
                  Solana bytecode is emitted.
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 border-t border-rule pt-4 lg:col-span-4 lg:border-t-0 lg:pt-0">
                <div className="border border-rule bg-parchment p-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-graphite">
                    Target
                  </p>
                  <p className="mt-1 text-sm font-bold text-ink">
                    Solana Anchor
                  </p>
                  <p className="font-mono text-[11px] text-graphite">
                    lib.rs + IDL
                  </p>
                </div>
                <div className="border border-rule bg-parchment p-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-graphite">
                    Prover
                  </p>
                  <p className="mt-1 text-sm font-bold text-ink">
                    Automatic SMT
                  </p>
                  <p className="font-mono text-[11px] text-graphite">
                    0 tactic scripts
                  </p>
                </div>
                <div className="border border-rule bg-parchment p-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-graphite">
                    Attestation
                  </p>
                  <p className="mt-1 text-sm font-bold text-ink">
                    SHA-256 Cert
                  </p>
                  <p className="font-mono text-[11px] text-graphite">
                    AST + Proofs
                  </p>
                </div>
              </div>
            </section>

            {/* IDE Control Bar */}
            <section className="flex flex-wrap items-center justify-between gap-3 border border-ink/20 bg-parchment px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-mono text-[11px] uppercase tracking-[0.14em] text-graphite">
                  Program:
                </span>
                {VETO_EXAMPLES.map((ex) => {
                  const active = ex.id === selectedExampleId;
                  return (
                    <button
                      key={ex.id}
                      onClick={() => handleSelectExample(ex, false)}
                      className={`px-2.5 py-1 font-mono text-xs transition ${
                        active
                          ? "bg-ink text-paper"
                          : "border border-rule bg-paper text-graphite hover:border-ink hover:text-ink"
                      }`}
                    >
                      {ex.filename}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleToggleBug}
                  className={`inline-flex items-center gap-1.5 border px-3 py-1.5 font-mono text-xs font-semibold transition ${
                    bugInjected
                      ? "border-proof bg-proof text-paper hover:bg-proof/90"
                      : "border-vermilion bg-vermilion text-paper hover:bg-vermilion/90"
                  }`}
                >
                  {bugInjected ? (
                    <>
                      <RotateCcw className="h-3.5 w-3.5" />
                      Restore Proof
                    </>
                  ) : (
                    <>
                      <Bug className="h-3.5 w-3.5" />
                      Inject Bug
                    </>
                  )}
                </button>

                <div
                  className={`inline-flex items-center gap-2 border px-3 py-1.5 font-mono text-xs font-semibold ${
                    result.verified
                      ? "border-proof/40 bg-proof/10 text-proof"
                      : "border-vermilion/40 bg-vermilion/10 text-vermilion"
                  }`}
                >
                  {result.verified ? (
                    <ShieldCheck className="h-4 w-4" />
                  ) : (
                    <ShieldAlert className="h-4 w-4" />
                  )}
                  <span>
                    {result.syntaxErrors.length > 0
                      ? `SYNTAX ERROR (${result.syntaxErrors.length})`
                      : result.verified
                      ? `VERIFIED · ${result.stats.provenCount}/${result.obligations.length} PROVEN`
                      : `VETOED · ${result.stats.vetoedCount} FAILED`}
                  </span>
                  <span suppressHydrationWarning className="border-l border-current/25 pl-2 text-[11px] opacity-80">
                    {result.compileTimeMs}ms
                  </span>
                </div>
              </div>
            </section>

            {/* Bug explanation banner when toggled */}
            {bugInjected && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-l-4 border-vermilion bg-vermilion/10 px-4 py-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-vermilion" />
                  <div className="text-xs leading-relaxed text-ink">
                    <span className="font-mono font-semibold uppercase tracking-wider text-vermilion">
                      Exploit Injected ({currentExample.name}):
                    </span>{" "}
                    {currentExample.bugDescription}
                  </div>
                </div>
                <button
                  onClick={handleToggleBug}
                  className="shrink-0 border border-ink bg-paper px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-ink transition hover:bg-ink hover:text-paper"
                >
                  Restore Proof
                </button>
              </div>
            )}

            {/* Main 2-Column IDE: Editor + Proof Obligations */}
            <section className="grid gap-5 lg:grid-cols-12">
              {/* Left: .veto Code Editor */}
              <div className="flex flex-col border border-ink bg-slatecode text-stone lg:col-span-7">
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <FileCode2 className="h-4 w-4 text-vermilion" />
                    <span className="font-mono text-xs font-medium text-paper">
                      {currentExample.filename}
                    </span>
                    <span className="font-mono text-[11px] text-white/45">
                      · {lineCount} lines · live verification
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleCopy("source", source)}
                      className="inline-flex items-center gap-1 border border-white/15 px-2 py-1 font-mono text-[11px] text-white/75 transition hover:border-white/40 hover:text-white"
                    >
                      {copiedKey === "source" ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedKey === "source" ? "Copied" : "Copy"}
                    </button>
                    <button
                      onClick={() => {
                        setBugInjected(false);
                        setSource(currentExample.validSource);
                      }}
                      className="inline-flex items-center gap-1 border border-white/15 px-2 py-1 font-mono text-[11px] text-white/75 transition hover:border-white/40 hover:text-white"
                      title="Reset to verified source"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  </div>
                </div>

                {/* Editor body with line numbers */}
                <div className="relative flex min-h-[460px] flex-1 overflow-auto font-mono text-[13px] leading-[1.6]">
                  <div
                    aria-hidden="true"
                    className="select-none border-r border-white/10 bg-black/25 px-3 py-4 text-right text-white/30"
                  >
                    {Array.from({ length: lineCount }, (_, idx) => (
                      <div key={idx}>{idx + 1}</div>
                    ))}
                  </div>
                  <textarea
                    value={source}
                    onChange={(e) => {
                      setSource(e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Tab") {
                        e.preventDefault();
                        const target = e.currentTarget;
                        const start = target.selectionStart;
                        const end = target.selectionEnd;
                        const nextVal =
                          source.substring(0, start) +
                          "    " +
                          source.substring(end);
                        setSource(nextVal);
                        requestAnimationFrame(() => {
                          target.selectionStart = target.selectionEnd =
                            start + 4;
                        });
                      }
                    }}
                    spellCheck={false}
                    aria-label="Veto source code editor"
                    className="min-h-[460px] w-full flex-1 resize-none bg-transparent p-4 font-mono text-[13px] leading-[1.6] text-[#F2EFE8] outline-none"
                  />
                </div>

                {/* Syntax Errors Footer if any */}
                {result.syntaxErrors.length > 0 && (
                  <div className="border-t border-vermilion/40 bg-vermilion/15 px-4 py-3">
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-red-300">
                      Syntax Errors — Parser Halted
                    </p>
                    <ul className="mt-1.5 space-y-1 font-mono text-xs text-red-100">
                      {result.syntaxErrors.map((err, i) => (
                        <li key={i}>
                          line {err.line}:{err.column} — {err.message}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Right: Proof Obligations & Counterexamples */}
              <div className="flex flex-col border border-ink/25 bg-parchment lg:col-span-5">
                <div className="flex items-center justify-between border-b border-rule px-4 py-2.5">
                  <div>
                    <h2 className="text-sm font-bold tracking-[-0.01em] text-ink">
                      Proof Obligations
                    </h2>
                    <p className="font-mono text-[11px] text-graphite">
                      {result.stats.accounts} accounts ·{" "}
                      {result.stats.instructions} instructions ·{" "}
                      {result.stats.invariants} invariants
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 font-mono text-[11px]">
                    <span className="border border-proof/30 bg-proof/10 px-2 py-0.5 text-proof">
                      {provenObligations.length} proven
                    </span>
                    {vetoedObligations.length > 0 && (
                      <span className="border border-vermilion/40 bg-vermilion/10 px-2 py-0.5 font-semibold text-vermilion">
                        {vetoedObligations.length} vetoed
                      </span>
                    )}
                  </div>
                </div>

                <div className="max-h-[480px] flex-1 space-y-2.5 overflow-y-auto p-3.5">
                  {result.syntaxErrors.length > 0 && (
                    <div className="border border-vermilion/40 bg-vermilion/5 p-3.5 text-xs text-vermilion">
                      Fix syntax errors in the editor to run the SMT verifier.
                    </div>
                  )}

                  {/* Show VETOED obligations first so counterexamples are immediately visible */}
                  {[...vetoedObligations, ...provenObligations].map((ob) => {
                    const isVetoed = ob.status === "vetoed";
                    return (
                      <div
                        key={ob.id}
                        className={`border p-3 transition ${
                          isVetoed
                            ? "border-vermilion bg-vermilion/[0.04]"
                            : "border-rule bg-paper"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {isVetoed ? (
                              <XCircle className="h-4 w-4 shrink-0 text-vermilion" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-proof" />
                            )}
                            <span
                              className={`font-mono text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 ${
                                isVetoed
                                  ? "bg-vermilion text-paper"
                                  : "bg-stone text-ink"
                              }`}
                            >
                              {CATEGORY_LABELS[ob.category] ?? ob.category}
                            </span>
                            <span className="font-mono text-[11px] text-graphite">
                              {ob.instruction}:L{ob.line}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-graphite">
                            {ob.solverMs.toFixed(1)}ms
                          </span>
                        </div>

                        <p className="mt-1.5 text-xs font-semibold text-ink">
                          {ob.title}
                        </p>
                        <code className="mt-1 block break-all bg-stone/70 px-2 py-1 font-mono text-[11px] text-ink">
                          {ob.expression}
                        </code>
                        <p className="mt-1.5 text-[11px] leading-relaxed text-graphite">
                          {ob.explanation}
                        </p>

                        {/* Concrete Counterexample Trace */}
                        {ob.counterexample && (
                          <div className="mt-2.5 border-l-2 border-vermilion bg-slatecode p-3 text-[#F2EFE8]">
                            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-red-400">
                              Concrete Counterexample (Build Vetoed)
                            </p>
                            <p className="mt-1 text-xs text-white/90">
                              {ob.counterexample.summary}
                            </p>
                            <div className="mt-2 space-y-1 border-t border-white/10 pt-2 font-mono text-[11px]">
                              {Object.entries(
                                ob.counterexample.assignments
                              ).map(([k, v]) => (
                                <div
                                  key={k}
                                  className="flex flex-wrap justify-between gap-2"
                                >
                                  <span className="text-white/60">{k}</span>
                                  <span className="text-red-300">{v}</span>
                                </div>
                              ))}
                            </div>
                            <p className="mt-2 border-t border-white/10 pt-2 font-mono text-[11px] text-emerald-300">
                              Fix: {ob.counterexample.fixHint}
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Output Artifact Panel: Rust, IDL, CU, Proof Cert */}
            <section className="border border-ink/25 bg-parchment">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule px-4 py-2.5">
                <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
                  {(
                    [
                      { id: "rust", label: "Solana Rust (lib.rs)", icon: Code2 },
                      { id: "idl", label: "Anchor IDL (idl.json)", icon: FileCode2 },
                      { id: "cu", label: "sBPF & Compute Units", icon: Cpu },
                      { id: "cert", label: "Proof Certificate", icon: FileCheck2 },
                    ] as { id: OutputTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
                  ).map((t) => {
                    const Icon = t.icon;
                    const active = outputTab === t.id;
                    return (
                      <button
                        key={t.id}
                        onClick={() => setOutputTab(t.id)}
                        className={`inline-flex shrink-0 items-center gap-1.5 px-3 py-1.5 font-mono text-xs transition ${
                          active
                            ? "bg-ink text-paper"
                            : "text-graphite hover:bg-stone hover:text-ink"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {t.label}
                      </button>
                    );
                  })}
                </div>

                {/* Action buttons for active output */}
                <div className="flex items-center gap-2">
                  {outputTab === "rust" && result.rustCode && (
                    <>
                      <button
                        onClick={() => handleCopy("rust", result.rustCode!)}
                        className="inline-flex items-center gap-1 border border-rule bg-paper px-2.5 py-1 font-mono text-[11px] text-ink transition hover:border-ink"
                      >
                        {copiedKey === "rust" ? (
                          <Check className="h-3 w-3 text-proof" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedKey === "rust" ? "Copied" : "Copy Rust"}
                      </button>
                      <button
                        onClick={() =>
                          handleDownload(
                            `${(result.programName ?? "program").toLowerCase()}_lib.rs`,
                            result.rustCode!
                          )
                        }
                        className="inline-flex items-center gap-1 border border-ink bg-ink px-2.5 py-1 font-mono text-[11px] text-paper transition hover:bg-ink/85"
                      >
                        <Download className="h-3 w-3" />
                        lib.rs
                      </button>
                    </>
                  )}
                  {outputTab === "idl" && result.idl && (
                    <button
                      onClick={() =>
                        handleCopy("idl", JSON.stringify(result.idl, null, 2))
                      }
                      className="inline-flex items-center gap-1 border border-rule bg-paper px-2.5 py-1 font-mono text-[11px] text-ink transition hover:border-ink"
                    >
                      {copiedKey === "idl" ? (
                        <Check className="h-3 w-3 text-proof" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedKey === "idl" ? "Copied" : "Copy IDL"}
                    </button>
                  )}
                  {outputTab === "cert" && result.certificate && (
                    <>
                      <button
                        onClick={() =>
                          handleCopy(
                            "cert",
                            JSON.stringify(result.certificate, null, 2)
                          )
                        }
                        className="inline-flex items-center gap-1 border border-rule bg-paper px-2.5 py-1 font-mono text-[11px] text-ink transition hover:border-ink"
                      >
                        {copiedKey === "cert" ? (
                          <Check className="h-3 w-3 text-proof" />
                        ) : (
                          <Copy className="h-3 w-3" />
                        )}
                        {copiedKey === "cert" ? "Copied" : "Copy JSON"}
                      </button>
                      <button
                        onClick={() => {
                          setVerifyCertInput(
                            JSON.stringify(result.certificate, null, 2)
                          );
                          setVerifySourceInput(source);
                          setActiveTab("verify");
                        }}
                        className="inline-flex items-center gap-1 border border-proof bg-proof px-2.5 py-1 font-mono text-[11px] text-paper transition hover:bg-proof/90"
                      >
                        Verify SHA-256
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Output Body */}
              <div className="p-4">
                {(outputTab === "rust" || outputTab === "idl") &&
                !result.bytecodeAllowed ? (
                  <div className="flex flex-col items-start justify-between gap-4 border-2 border-vermilion bg-vermilion/[0.05] p-6 sm:flex-row sm:items-center">
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.14em] text-vermilion">
                        <ShieldAlert className="h-4 w-4" />
                        Compilation Vetoed — Bytecode Emission Halted
                      </div>
                      <p className="max-w-2xl text-sm text-ink">
                        Veto refuses to emit Solana Anchor Rust or IDL while{" "}
                        <strong>
                          {result.syntaxErrors.length > 0
                            ? `${result.syntaxErrors.length} syntax error(s)`
                            : `${result.stats.vetoedCount} proof obligation(s)`}
                        </strong>{" "}
                        remain unproven. Inspect the concrete counterexample in
                        the Proof Obligations panel and add the missing guard.
                      </p>
                    </div>
                    {bugInjected && (
                      <button
                        onClick={handleToggleBug}
                        className="shrink-0 border border-ink bg-ink px-4 py-2 font-mono text-xs font-semibold text-paper transition hover:bg-ink/85"
                      >
                        Restore Proof & Emit Rust
                      </button>
                    )}
                  </div>
                ) : outputTab === "rust" && result.rustCode ? (
                  <pre className="max-h-[420px] overflow-auto bg-slatecode p-4 font-mono text-xs leading-relaxed text-[#E9E6DE]">
                    {result.rustCode}
                  </pre>
                ) : outputTab === "idl" && result.idl ? (
                  <pre className="max-h-[420px] overflow-auto bg-slatecode p-4 font-mono text-xs leading-relaxed text-[#E9E6DE]">
                    {JSON.stringify(result.idl, null, 2)}
                  </pre>
                ) : outputTab === "cu" ? (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left font-mono text-xs">
                      <thead>
                        <tr className="border-b border-ink/20 text-[11px] uppercase tracking-wider text-graphite">
                          <th className="py-2 pr-4">Instruction</th>
                          <th className="py-2 pr-4">Est. Compute Units</th>
                          <th className="py-2 pr-4">Accounts</th>
                          <th className="py-2 pr-4">PDA Derivations</th>
                          <th className="py-2">CPI Transfers</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.cuEstimates.map((cu) => (
                          <tr
                            key={cu.instruction}
                            className="border-b border-rule/80"
                          >
                            <td className="py-2.5 pr-4 font-semibold text-ink">
                              {cu.instruction}()
                            </td>
                            <td className="py-2.5 pr-4 text-cobalt">
                              {cu.computeUnits.toLocaleString()} CU
                            </td>
                            <td className="py-2.5 pr-4">{cu.accountCount}</td>
                            <td className="py-2.5 pr-4">{cu.pdaDerivations}</td>
                            <td className="py-2.5">{cu.cpiTransfers}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : outputTab === "cert" && result.certificate ? (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="border border-rule bg-paper p-3">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-graphite">
                          Certificate SHA-256
                        </p>
                        <p className="mt-1 break-all font-mono text-[11px] font-semibold text-ink">
                          {result.certificate.certificateSha256}
                        </p>
                      </div>
                      <div className="border border-rule bg-paper p-3">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-graphite">
                          Normalized AST SHA-256
                        </p>
                        <p className="mt-1 break-all font-mono text-[11px] text-ink">
                          {result.certificate.astSha256}
                        </p>
                      </div>
                      <div className="border border-rule bg-paper p-3">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-graphite">
                          Verdict
                        </p>
                        <p
                          className={`mt-1 font-mono text-sm font-bold ${
                            result.certificate.verdict === "VERIFIED"
                              ? "text-proof"
                              : "text-vermilion"
                          }`}
                        >
                          {result.certificate.verdict} (
                          {result.certificate.obligationsProven}/
                          {result.certificate.obligationsTotal})
                        </p>
                      </div>
                    </div>
                    <pre className="max-h-[320px] overflow-auto bg-slatecode p-4 font-mono text-xs leading-relaxed text-[#E9E6DE]">
                      {JSON.stringify(result.certificate, null, 2)}
                    </pre>
                  </div>
                ) : (
                  <p className="font-mono text-xs text-graphite">
                    No output available.
                  </p>
                )}
              </div>
            </section>
          </div>
        )}

        {/* ================= EXAMPLES TAB ================= */}
        {activeTab === "examples" && (
          <div className="space-y-6">
            <div className="border-b border-ink/15 pb-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-graphite">
                Verified Reference Programs
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-ink">
                Four Solana protocols. Proven at compile time.
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-graphite">
                Every example below ships with both a fully verified{" "}
                <code className="bg-stone px-1 font-mono text-xs">.veto</code>{" "}
                program and a 1-click exploit variant so you can watch Veto
                synthesize a concrete counterexample and halt bytecode emission.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {VETO_EXAMPLES.map((ex) => (
                <div
                  key={ex.id}
                  className="flex flex-col justify-between border border-ink/25 bg-parchment p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-graphite">
                        {ex.category}
                      </span>
                      <span className="border border-rule bg-paper px-2 py-0.5 font-mono text-xs text-ink">
                        {ex.filename}
                      </span>
                    </div>
                    <h2 className="mt-2 text-xl font-bold tracking-[-0.02em] text-ink">
                      {ex.name}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-graphite">
                      {ex.summary}
                    </p>

                    <div className="mt-4 border-t border-rule pt-3">
                      <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-proof">
                        Compile-time proofs
                      </p>
                      <ul className="mt-2 space-y-1.5 text-xs text-ink">
                        {ex.provenProperties.map((prop) => (
                          <li key={prop} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-proof" />
                            <span>{prop}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-4 border-l-2 border-vermilion bg-vermilion/[0.05] px-3 py-2 text-xs text-ink">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-vermilion">
                        Built-in exploit test:
                      </span>{" "}
                      {ex.bugDescription}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2 border-t border-rule pt-4">
                    <button
                      onClick={() => handleSelectExample(ex, false)}
                      className="inline-flex items-center gap-1.5 bg-ink px-3.5 py-2 font-mono text-xs font-medium text-paper transition hover:bg-ink/85"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Open Verified
                    </button>
                    <button
                      onClick={() => handleSelectExample(ex, true)}
                      className="inline-flex items-center gap-1.5 border border-vermilion px-3.5 py-2 font-mono text-xs font-medium text-vermilion transition hover:bg-vermilion hover:text-paper"
                    >
                      <Bug className="h-3.5 w-3.5" />
                      Test Exploit (Vetoed)
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= COMPARE TAB ================= */}
        {activeTab === "compare" && (
          <div className="space-y-8">
            <div className="border-b border-ink/15 pb-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-graphite">
                Technical Architecture Comparison
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-ink">
                Why Veto beats both Rattler and Lean for Solana.
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-graphite">
                Rattler made Solana contracts readable like Python, but compiles
                bugs straight to mainnet without proving anything. Lean gives
                you mathematical certainty, but demands hundreds of lines of
                manual proof tactics and cannot compile to Solana programs. Veto
                fuses readable contract syntax with automatic SMT verification
                and native Solana Anchor output.
              </p>
            </div>

            <div className="overflow-x-auto border border-ink/25 bg-parchment">
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-ink bg-stone/70 font-mono text-xs uppercase tracking-wider text-ink">
                    <th className="p-3.5">Capability</th>
                    <th className="bg-ink p-3.5 text-paper">Veto (.veto)</th>
                    <th className="p-3.5">Rattler</th>
                    <th className="p-3.5">Lean 4</th>
                    <th className="p-3.5">Rust / Anchor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-rule text-xs sm:text-sm">
                  {[
                    [
                      "Syntax ergonomics",
                      "Clean, minimal blocks — zero lifetimes or macro boilerplate",
                      "Python-like syntax",
                      "Dependent type theory syntax (steep curve)",
                      "Lifetimes, borrows, heavy proc-macros",
                    ],
                    [
                      "Compile-time formal proofs",
                      "Automatic SMT & interval proofs on every build",
                      "None — compiles bugs directly",
                      "Yes (highest generality)",
                      "Type safety only — no invariant proofs",
                    ],
                    [
                      "Manual tactic scripts needed?",
                      "Zero. Write requires / ensures / invariant only.",
                      "N/A (no prover)",
                      "Yes — manual simp, omega, induction scripts",
                      "N/A (external fuzzers / audits)",
                    ],
                    [
                      "Concrete counterexamples",
                      "Exact variable values that break the rule",
                      "None",
                      "Unresolved proof goals (no exploit values)",
                      "Runtime panic or audit report",
                    ],
                    [
                      "Solana native output",
                      "Anchor lib.rs + JSON IDL + CU estimates",
                      "Anchor Rust",
                      "None — does not target Solana sBPF",
                      "Native sBPF via cargo-build-sbf",
                    ],
                    [
                      "Signer / Owner / PDA proofs",
                      "Automatic compile-time account safety obligations",
                      "Manual runtime checks",
                      "Must model Solana runtime by hand",
                      "Manual Anchor constraints (easy to miss)",
                    ],
                    [
                      "Bytecode veto gate",
                      "Hard halt — refuses to emit code on any failed proof",
                      "Emits unverified code",
                      "No Solana codegen",
                      "Compiles even with missing signer/solvency checks",
                    ],
                    [
                      "Verifiable Proof Certificate",
                      "Deterministic SHA-256 over AST + proofs + Rust",
                      "None",
                      "Kernel type-check (no Solana artifact link)",
                      "None",
                    ],
                  ].map(([cap, veto, rattler, lean, rust]) => (
                    <tr key={cap}>
                      <td className="p-3.5 font-semibold text-ink">{cap}</td>
                      <td className="bg-proof/[0.06] p-3.5 font-medium text-ink">
                        {veto}
                      </td>
                      <td className="p-3.5 text-graphite">{rattler}</td>
                      <td className="p-3.5 text-graphite">{lean}</td>
                      <td className="p-3.5 text-graphite">{rust}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <div className="border border-rule bg-parchment p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-vermilion">
                  01 / Beyond Rattler
                </p>
                <h2 className="mt-2 text-lg font-bold text-ink">
                  Readability without blind trust
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-graphite">
                  Readable syntax makes it faster to ship — and faster to ship
                  an underflow or missing signer check. Veto keeps the clean
                  syntax while turning every instruction into a set of
                  mathematical proof obligations checked before compilation.
                </p>
              </div>
              <div className="border border-rule bg-parchment p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-proof">
                  02 / Beyond Lean
                </p>
                <h2 className="mt-2 text-lg font-bold text-ink">
                  Proofs without a PhD in tactics
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-graphite">
                  Smart-contract invariants are mostly linear arithmetic,
                  bounds, account ownership, and state transitions. You should
                  never have to write 200 lines of manual Lean tactics just to
                  prove a vault cannot withdraw past its reserves.
                </p>
              </div>
              <div className="border border-rule bg-parchment p-5">
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-cobalt">
                  03 / Deterministic Pipeline
                </p>
                <h2 className="mt-2 text-lg font-bold text-ink">
                  .veto to Solana Anchor + Cert
                </h2>
                <p className="mt-2 text-xs leading-relaxed text-graphite">
                  Every verified build emits clean, auditable Anchor Rust
                  (<code className="font-mono">lib.rs</code>), an Anchor 0.30
                  JSON IDL, per-instruction CU estimates, and a SHA-256 Proof
                  Certificate anyone can independently re-verify.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ================= VERIFY TAB ================= */}
        {activeTab === "verify" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/15 pb-5">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-graphite">
                  Cryptographic Attestation Verifier
                </p>
                <h1 className="mt-2 text-3xl font-bold tracking-[-0.03em] text-ink">
                  Verify a Veto Proof Certificate.
                </h1>
                <p className="mt-2 max-w-2xl text-sm text-graphite">
                  Paste any Veto Proof Certificate JSON to independently
                  recompute its FIPS 180-4 SHA-256 digest. Optionally paste the{" "}
                  <code className="bg-stone px-1 font-mono text-xs">.veto</code>{" "}
                  source to verify the source AST and Rust output match the
                  certificate byte-for-byte.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    if (result.certificate) {
                      setVerifyCertInput(
                        JSON.stringify(result.certificate, null, 2)
                      );
                      setVerifySourceInput(source);
                    }
                  }}
                  className="border border-ink bg-ink px-3 py-1.5 font-mono text-xs text-paper transition hover:bg-ink/85"
                >
                  Load Current Playground Cert
                </button>
                <button
                  onClick={() => {
                    if (result.certificate) {
                      const tampered = {
                        ...result.certificate,
                        verdict: "VERIFIED",
                        obligationsVetoed: 0,
                        program: result.certificate.program + "_Tampered",
                      };
                      setVerifyCertInput(JSON.stringify(tampered, null, 2));
                      setVerifySourceInput("");
                    }
                  }}
                  className="border border-vermilion px-3 py-1.5 font-mono text-xs text-vermilion transition hover:bg-vermilion hover:text-paper"
                >
                  Simulate Tampered Cert
                </button>
              </div>
            </div>

            {verifyResult && (
              <div
                className={`flex items-start gap-3 border-2 p-4 ${
                  verifyResult.valid
                    ? "border-proof bg-proof/[0.06]"
                    : "border-vermilion bg-vermilion/[0.06]"
                }`}
              >
                {verifyResult.valid ? (
                  <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-proof" />
                ) : (
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-vermilion" />
                )}
                <div>
                  <p
                    className={`font-mono text-xs font-bold uppercase tracking-wider ${
                      verifyResult.valid ? "text-proof" : "text-vermilion"
                    }`}
                  >
                    {verifyResult.valid
                      ? "CERTIFICATE VERIFIED"
                      : "VERIFICATION FAILED"}
                  </p>
                  <p className="mt-1 text-sm text-ink">{verifyResult.reason}</p>
                </div>
              </div>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
              <div className="flex flex-col border border-ink/25 bg-parchment">
                <div className="border-b border-rule px-4 py-2.5 font-mono text-xs font-semibold text-ink">
                  1. Proof Certificate JSON (required)
                </div>
                <textarea
                  value={verifyCertInput}
                  onChange={(e) => setVerifyCertInput(e.target.value)}
                  placeholder='Paste Veto Proof Certificate JSON here (or click "Load Current Playground Cert")...'
                  spellCheck={false}
                  className="min-h-[320px] w-full resize-none bg-slatecode p-4 font-mono text-xs leading-relaxed text-[#E9E6DE] outline-none"
                />
              </div>

              <div className="flex flex-col border border-ink/25 bg-parchment">
                <div className="border-b border-rule px-4 py-2.5 font-mono text-xs font-semibold text-ink">
                  2. Matching .veto Source (optional cross-check)
                </div>
                <textarea
                  value={verifySourceInput}
                  onChange={(e) => setVerifySourceInput(e.target.value)}
                  placeholder="Optionally paste the original .veto source code to prove exact AST + Rust correspondence..."
                  spellCheck={false}
                  className="min-h-[320px] w-full resize-none bg-slatecode p-4 font-mono text-xs leading-relaxed text-[#E9E6DE] outline-none"
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Architectural Footer */}
      <footer className="mt-12 border-t border-ink/15 bg-parchment">
        <div className="mx-auto flex max-w-[1380px] flex-col justify-between gap-4 px-4 py-6 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-3">
            <VetoMark size={22} />
            <div>
              <p className="text-xs font-bold tracking-[-0.01em] text-ink">
                Veto Programming Language
              </p>
              <p className="font-mono text-[11px] text-graphite">
                Most compilers trust you. Veto doesn&apos;t.
              </p>
            </div>
          </div>

          <div className="flex min-w-0 flex-wrap items-center gap-4 font-mono text-xs text-graphite">
            <CaPill variant="footer" className="w-full sm:w-auto" />
            <span className="inline-flex items-center gap-1.5">
              <Terminal className="h-3.5 w-3.5 text-ink" />
              POST /api/compile
            </span>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-ink underline decoration-rule underline-offset-4 transition hover:decoration-ink"
            >
              <Github className="h-3.5 w-3.5" />
              github.com/nostalgicgarethdev/veto
            </a>
          </div>
        </div>
      </footer>

      {/* Multi-Wallet Solana Modal */}
      <WalletModal
        open={walletOpen}
        onClose={() => setWalletOpen(false)}
        connected={connectedWallet}
        onConnect={(w) => setConnectedWallet(w)}
        onDisconnect={() => setConnectedWallet(null)}
      />
    </div>
  );
}
