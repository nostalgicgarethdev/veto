#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { compileVeto } from "../src/compiler/index";

const args = process.argv.slice(2);
const file = args[0];

if (!file) {
  console.error("Usage: veto <program.veto> [--emit-rust] [--emit-idl] [--cert]");
  process.exit(1);
}

const source = fs.readFileSync(path.resolve(file), "utf8");
const result = compileVeto(source);

if (result.syntaxErrors.length > 0) {
  console.error(`VETO SYNTAX ERROR in ${file}:`);
  for (const err of result.syntaxErrors) {
    console.error(`  line ${err.line}:${err.column} — ${err.message}`);
  }
  process.exit(2);
}

console.log(
  `Veto v0.5.0 | ${result.programName} | ${result.stats.provenCount}/${result.obligations.length} obligations proven (${result.compileTimeMs}ms)`
);

if (!result.verified) {
  console.error("\nBUILD VETOED — bytecode emission halted:");
  for (const ob of result.obligations.filter((o) => o.status === "vetoed")) {
    console.error(`  [VETOED] ${ob.id} (${ob.instruction}, line ${ob.line}): ${ob.title}`);
    if (ob.counterexample) {
      console.error(`    Counterexample: ${ob.counterexample.summary}`);
      for (const [k, v] of Object.entries(ob.counterexample.assignments)) {
        console.error(`      ${k} = ${v}`);
      }
      console.error(`    Fix: ${ob.counterexample.fixHint}`);
    }
  }
  process.exit(1);
}

console.log(`VERIFIED | Certificate SHA-256: ${result.certificate?.certificateSha256}`);
if (args.includes("--emit-rust") && result.rustCode) {
  console.log("\n" + result.rustCode);
}
if (args.includes("--emit-idl") && result.idl) {
  console.log("\n" + JSON.stringify(result.idl, null, 2));
}
if (args.includes("--cert") && result.certificate) {
  console.log("\n" + JSON.stringify(result.certificate, null, 2));
}
