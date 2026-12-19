import { estimateComputeUnits, generateAnchorIdl, generateAnchorRust } from "./codegen";
import { sha256Hex } from "./hash";
import { parseVeto } from "./parser";
import { CompileResult, ProofCertificate } from "./types";
import { verifyProgram } from "./verifier";

export * from "./types";
export { sha256Hex } from "./hash";
export { parseVeto, exprToString } from "./parser";
export { verifyProgram } from "./verifier";
export { generateAnchorRust, generateAnchorIdl, estimateComputeUnits } from "./codegen";

function stableAstString(obj: unknown): string {
  return JSON.stringify(obj, (_, v) => (typeof v === "bigint" ? v.toString() : v));
}

export function compileVeto(source: string): CompileResult {
  const start = typeof performance !== "undefined" ? performance.now() : Date.now();

  const { program, errors } = parseVeto(source);

  if (!program || errors.length > 0) {
    const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - start;
    return {
      ok: false,
      verified: false,
      bytecodeAllowed: false,
      programName: program?.name ?? null,
      syntaxErrors: errors,
      obligations: [],
      rustCode: null,
      idl: null,
      cuEstimates: [],
      certificate: null,
      compileTimeMs: Math.max(0.2, Number(elapsed.toFixed(2))),
      stats: {
        accounts: program?.accounts.length ?? 0,
        instructions: program?.instructions.length ?? 0,
        invariants: program?.invariants.length ?? 0,
        provenCount: 0,
        vetoedCount: 0,
      },
    };
  }

  const obligations = verifyProgram(program);
  const provenCount = obligations.filter((o) => o.status === "proven").length;
  const vetoedCount = obligations.filter((o) => o.status === "vetoed").length;
  const verified = vetoedCount === 0;

  const sourceSha256 = sha256Hex(source.trim());
  const astSha256 = sha256Hex(stableAstString(program));

  const rustCode = verified ? generateAnchorRust(program, astSha256.slice(0, 16)) : null;
  const idl = verified ? generateAnchorIdl(program) : null;
  const cuEstimates = estimateComputeUnits(program);
  const rustSha256 = rustCode ? sha256Hex(rustCode) : null;

  const certBody = {
    version: "1.0",
    compiler: "veto-0.5.0",
    program: program.name,
    verdict: verified ? ("VERIFIED" as const) : ("VETOED" as const),
    sourceSha256,
    astSha256,
    rustSha256,
    obligationsTotal: obligations.length,
    obligationsProven: provenCount,
    obligationsVetoed: vetoedCount,
    checks: obligations.map((o) => ({
      id: o.id,
      instruction: o.instruction,
      category: o.category,
      status: o.status,
      expression: o.expression,
    })),
  };

  const certificateSha256 = sha256Hex(JSON.stringify(certBody));
  const certificate: ProofCertificate = {
    ...certBody,
    certificateSha256,
  };

  const elapsed = (typeof performance !== "undefined" ? performance.now() : Date.now()) - start;

  return {
    ok: true,
    verified,
    bytecodeAllowed: verified,
    programName: program.name,
    syntaxErrors: [],
    obligations,
    rustCode,
    idl,
    cuEstimates,
    certificate,
    compileTimeMs: Math.max(0.4, Number(elapsed.toFixed(2))),
    stats: {
      accounts: program.accounts.length,
      instructions: program.instructions.length,
      invariants: program.invariants.length,
      provenCount,
      vetoedCount,
    },
  };
}

export function verifyCertificateJson(
  certJson: string,
  optionalSource?: string
): {
  valid: boolean;
  reason: string;
  certificate?: ProofCertificate;
  sourceMatches?: boolean;
} {
  let parsed: ProofCertificate;
  try {
    parsed = JSON.parse(certJson) as ProofCertificate;
  } catch {
    return { valid: false, reason: "Invalid JSON syntax in Proof Certificate." };
  }

  if (!parsed || typeof parsed !== "object" || !parsed.certificateSha256) {
    return { valid: false, reason: "Missing required field 'certificateSha256'." };
  }

  const { certificateSha256, ...body } = parsed;
  const recomputed = sha256Hex(JSON.stringify(body));

  if (recomputed !== certificateSha256) {
    return {
      valid: false,
      reason: `Certificate SHA-256 mismatch. Expected ${recomputed.slice(0, 16)}..., found ${certificateSha256.slice(0, 16)}... (tampered certificate).`,
      certificate: parsed,
    };
  }

  if (optionalSource && optionalSource.trim().length > 0) {
    const compiled = compileVeto(optionalSource);
    if (!compiled.certificate) {
      return {
        valid: false,
        reason: "Provided .veto source failed to parse.",
        certificate: parsed,
        sourceMatches: false,
      };
    }
    const matches = compiled.certificate.certificateSha256 === certificateSha256;
    return {
      valid: matches && parsed.verdict === "VERIFIED",
      reason: matches
        ? parsed.verdict === "VERIFIED"
          ? "Exact cryptographic match: source AST, proof obligations, and Rust output hash match certificate."
          : "Source matches certificate, but verdict is VETOED (failed proof obligations)."
        : "Certificate is internally valid, but does NOT match the provided .veto source code.",
      certificate: parsed,
      sourceMatches: matches,
    };
  }

  return {
    valid: parsed.verdict === "VERIFIED",
    reason:
      parsed.verdict === "VERIFIED"
        ? `Certificate SHA-256 integrity verified (${parsed.obligationsProven}/${parsed.obligationsTotal} obligations proven for ${parsed.program}).`
        : `Certificate hash is intact, but program ${parsed.program} was VETOED (${parsed.obligationsVetoed} failed proofs).`,
    certificate: parsed,
  };
}
