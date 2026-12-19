"use client";

import React, { useEffect, useState } from "react";
import { X, Check, ExternalLink } from "lucide-react";

export interface ConnectedWallet {
  name: string;
  address: string;
}

interface SolanaProvider {
  isPhantom?: boolean;
  isSolflare?: boolean;
  isBackpack?: boolean;
  isJupiter?: boolean;
  connect: (opts?: { onlyIfTrusted?: boolean }) => Promise<{ publicKey?: { toString(): string } }>;
  disconnect?: () => Promise<void>;
  publicKey?: { toString(): string };
}

declare global {
  interface Window {
    phantom?: { solana?: SolanaProvider };
    solflare?: SolanaProvider;
    backpack?: { solana?: SolanaProvider } | SolanaProvider;
    jupiter?: { solana?: SolanaProvider } | SolanaProvider;
    solana?: SolanaProvider;
  }
}

interface WalletOption {
  id: string;
  name: string;
  installUrl: string;
  detect: () => SolanaProvider | null;
}

const WALLET_OPTIONS: WalletOption[] = [
  {
    id: "jupiter",
    name: "Jupiter",
    installUrl: "https://jup.ag",
    detect: () => {
      if (typeof window === "undefined") return null;
      const j = window.jupiter;
      if (j && "connect" in j) return j as SolanaProvider;
      if (j && "solana" in j && j.solana) return j.solana;
      if (window.solana?.isJupiter) return window.solana;
      return null;
    },
  },
  {
    id: "solflare",
    name: "Solflare",
    installUrl: "https://solflare.com",
    detect: () => {
      if (typeof window === "undefined") return null;
      if (window.solflare?.connect) return window.solflare;
      if (window.solana?.isSolflare) return window.solana;
      return null;
    },
  },
  {
    id: "backpack",
    name: "Backpack",
    installUrl: "https://backpack.app",
    detect: () => {
      if (typeof window === "undefined") return null;
      const b = window.backpack;
      if (b && "connect" in b) return b as SolanaProvider;
      if (b && "solana" in b && b.solana) return b.solana;
      if (window.solana?.isBackpack) return window.solana;
      return null;
    },
  },
  {
    id: "phantom",
    name: "Phantom",
    installUrl: "https://phantom.app",
    detect: () => {
      if (typeof window === "undefined") return null;
      if (window.phantom?.solana?.connect) return window.phantom.solana;
      if (window.solana?.isPhantom) return window.solana;
      return null;
    },
  },
];

export function WalletModal({
  open,
  onClose,
  connected,
  onConnect,
  onDisconnect,
}: {
  open: boolean;
  onClose: () => void;
  connected: ConnectedWallet | null;
  onConnect: (w: ConnectedWallet) => void;
  onDisconnect: () => void;
}) {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [detected, setDetected] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!open) return;
    setStatusMsg(null);
    const map: Record<string, boolean> = {};
    for (const opt of WALLET_OPTIONS) {
      map[opt.id] = Boolean(opt.detect());
    }
    setDetected(map);
  }, [open]);

  if (!open) return null;

  const handleSelect = async (opt: WalletOption) => {
    setStatusMsg(null);
    const provider = opt.detect();
    if (!provider) {
      setStatusMsg(
        `${opt.name} extension was not detected in this browser. Install it to connect.`
      );
      return;
    }
    try {
      setBusyId(opt.id);
      const res = await provider.connect();
      const addr = res?.publicKey?.toString() ?? provider.publicKey?.toString();
      if (!addr) {
        setStatusMsg(`${opt.name} did not return a public key.`);
        return;
      }
      onConnect({ name: opt.name, address: addr });
      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Connection rejected";
      setStatusMsg(`${opt.name}: ${msg}`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Connect Solana wallet"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md border border-ink bg-parchment p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-rule pb-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-graphite">
              Solana Wallet Standard
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-[-0.02em] text-ink">
              Connect wallet
            </h2>
          </div>
          <button
            onClick={onClose}
            className="border border-rule p-1.5 text-graphite transition hover:border-ink hover:text-ink"
            aria-label="Close wallet picker"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-graphite">
          Read-only wallet connection for binding your Solana deployer authority
          in generated Anchor templates. No transactions are requested.
        </p>

        {connected && (
          <div className="mt-4 flex items-center justify-between border border-proof/40 bg-proof/5 px-3.5 py-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-proof">
                Connected via {connected.name}
              </p>
              <p className="mt-0.5 font-mono text-xs text-ink">
                {connected.address.slice(0, 6)}...{connected.address.slice(-6)}
              </p>
            </div>
            <button
              onClick={() => {
                onDisconnect();
                onClose();
              }}
              className="border border-ink px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-wider text-ink transition hover:bg-ink hover:text-paper"
            >
              Disconnect
            </button>
          </div>
        )}

        <div className="mt-4 space-y-2">
          {WALLET_OPTIONS.map((opt) => {
            const isFound = Boolean(detected[opt.id]);
            return (
              <div
                key={opt.id}
                className="flex items-center justify-between border border-rule bg-paper px-3.5 py-2.5 transition hover:border-ink"
              >
                <button
                  onClick={() => handleSelect(opt)}
                  disabled={busyId === opt.id}
                  className="flex flex-1 items-center justify-between text-left"
                >
                  <span className="text-sm font-semibold text-ink">
                    {opt.name}
                  </span>
                  <span
                    className={`font-mono text-[11px] uppercase tracking-wider ${
                      isFound ? "text-proof" : "text-graphite"
                    }`}
                  >
                    {busyId === opt.id
                      ? "Connecting..."
                      : isFound
                      ? "Detected"
                      : "Not installed"}
                  </span>
                </button>
                {!isFound && (
                  <a
                    href={opt.installUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="ml-3 border-l border-rule pl-3 text-graphite transition hover:text-ink"
                    title={`Install ${opt.name}`}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
                {isFound && (
                  <span className="ml-2 text-proof">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {statusMsg && (
          <p className="mt-3 border-l-2 border-vermilion bg-vermilion/5 px-3 py-2 font-mono text-xs text-vermilion">
            {statusMsg}
          </p>
        )}
      </div>
    </div>
  );
}
