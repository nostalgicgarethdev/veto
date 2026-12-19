# Veto (`.veto`)

**Most compilers trust you. Veto doesn't.**

Veto is a formally verified smart-contract programming language for Solana. It combines clean, readable contract syntax with automatic compile-time formal verification — proving every signer check, owner check, PDA seed derivation, arithmetic bound, and state invariant before a single line of Solana bytecode is emitted.

If any reachable execution path can underflow, divide by zero, bypass a signer check, or breach a program invariant, **Veto vetoes the build** and outputs a concrete counterexample showing the exact inputs that break your contract.

---

## Why Veto Beats Rattler and Lean for Solana

| Capability | **Veto (`.veto`)** | **Rattler** | **Lean 4** | **Rust / Anchor** |
| :--- | :--- | :--- | :--- | :--- |
| **Syntax** | Clean, minimal blocks — zero lifetimes or macro boilerplate | Python-like | Dependent type theory | Lifetimes, borrows, heavy macros |
| **Compile-time formal proofs** | **Automatic SMT & interval proofs on every build** | None | Yes (manual) | Type safety only |
| **Manual tactic scripts?** | **Zero** — write `requires`, `ensures`, `invariant` only | N/A | Required (`simp`, `omega`, induction) | N/A |
| **Concrete counterexamples** | **Exact variable assignments that trigger the exploit** | None | Unresolved proof goals | Runtime panic / audit |
| **Solana native output** | **Anchor `lib.rs` + Anchor 0.30 JSON IDL + CU estimates** | Anchor Rust | None (no sBPF target) | Native sBPF |
| **Account safety proofs** | **Automatic signer, owner, PDA, and no-reinit checks** | Manual | Must model Solana runtime by hand | Manual constraints |
| **Bytecode veto gate** | **Hard halt on any failed proof** | Compiles bugs | No Solana codegen | Compiles missing guards |
| **Cryptographic Proof Cert** | **Deterministic SHA-256 over AST + proofs + Rust** | None | Kernel check only | None |

---

## Example: Solvency-Proven Vault (`examples/vault.veto`)

```veto
program SolvencyVault {
    account Vault {
        authority: pubkey,
        balance: u64,
        reserved: u64,
    }

    invariant vault.balance >= vault.reserved

    instruction withdraw(
        mut pda("vault") vault: Vault,
        signer authority: pubkey,
        amount: u64,
    )
        requires authority == vault.authority
        requires amount > 0
        requires vault.balance - amount >= vault.reserved
        ensures vault.balance == old(vault.balance) - amount
    {
        vault.balance -= amount
        transfer(vault, authority, amount)
        emit Withdrawn(amount: amount)
    }
}
```

If someone removes `requires vault.balance - amount >= vault.reserved`, Veto halts compilation immediately:

```text
BUILD VETOED — bytecode emission halted:
  [VETOED] INV-08 (withdraw, line 44): Invariant preserved: vault.balance >= vault.reserved
    Counterexample: Post-state vault.balance drops below vault.reserved, violating program solvency invariant.
      old(vault.balance) = 100
      vault.reserved     = 80
      amount             = 50
      new(vault.balance) = 50 (< 80 VIOLATION)
    Fix: Add precondition: requires vault.balance - amount >= vault.reserved
```

---

## Repository Layout

```text
veto/
├── src/
│   ├── compiler/
│   │   ├── lexer.ts       # Tokenizer with line:column spans
│   │   ├── parser.ts      # Recursive-descent parser -> typed AST
│   │   ├── verifier.ts    # Symbolic + interval + constraint verifier & counterexample synthesis
│   │   ├── codegen.ts     # Anchor Rust (lib.rs), Anchor 0.30 IDL, sBPF CU estimator
│   │   ├── hash.ts        # Isomorphic FIPS 180-4 SHA-256 for Proof Certificates
│   │   ├── examples.ts    # Vault, Escrow, ConstantProductAMM, FairLaunch
│   │   └── index.ts       # Unified compileVeto() + verifyCertificateJson() API
│   ├── app/
│   │   ├── api/compile/   # Serverless POST /api/compile endpoint
│   │   └── page.tsx       # Interactive Web IDE, Examples, Compare & Cert Verifier
│   └── components/        # Playground UI, Wallet Standard modal, Veto emblem
├── cli/
│   └── veto.ts            # CLI runner for local .veto compilation & proof verification
└── examples/
    ├── vault.veto
    ├── escrow.veto
    ├── amm.veto
    └── fairlaunch.veto
```

---

## Usage

### Web Playground & API
```bash
npm install
npm run dev
```

### HTTP Compiler API
```bash
curl -X POST https://<your-veto-deployment>/api/compile \
  -H "Content-Type: application/json" \
  -d '{"source": "program P { account A { authority: pubkey, balance: u64 } }"}'
```

### Local CLI
```bash
npx tsx cli/veto.ts examples/vault.veto --emit-rust
npx tsx cli/veto.ts examples/amm.veto --emit-idl --cert
```
