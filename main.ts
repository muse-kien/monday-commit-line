// Monday Morning Commit Message — make.fun entry
// Competition: u-carbon-forge-the-monday-morning-commit-message-e1c0ff59
//
// The program writes exactly ONE line to /output/entry.txt: a single
// git commit subject line, in deadpan Conventional Commits voice,
// explaining why production broke on Monday morning. No trailing
// newline, no body, no commentary — the sealed gate only accepts
// 1..200 UTF-8 characters, so the writer validates before it writes.
//
// The joke, in three beats (see design spec):
//   1. `pin is-weekday@1.0.4` — production depends on a micro-package
//      just to know what day it is.
//   2. `moved Mondays to the Enterprise tier` — the 2.0.0 rugpull
//      monetized a calendar day, so the outage waited until Monday.
//   3. `returned HTTP 402` — deadpan protocol accuracy; 402 is
//      Payment Required. The punchline lands on the last token.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ENTRY_LINE =
  "chore(deps): pin is-weekday@1.0.4 after 2.0.0 moved Mondays to the Enterprise tier and returned HTTP 402";

// The sealed gate accepts 1..200 characters; keep a hard margin below it.
export const GATE_MAX_CHARS = 200;

export const GATE_RULES = {
  minChars: 1,
  maxChars: GATE_MAX_CHARS,
  singleLine: true,
  trailingNewline: false,
} as const;

export type GateFailure = {
  rule: string;
  detail: string;
};

/** Return every gate rule the line breaks, or an empty list when it passes. */
export function gateFailures(line: string): GateFailure[] {
  const failures: GateFailure[] = [];
  if (line.length < GATE_RULES.minChars || line.trim().length === 0) {
    failures.push({ rule: "non-blank", detail: "entry must not be blank" });
  }
  if (line.length > GATE_RULES.maxChars) {
    failures.push({
      rule: "max-chars",
      detail: `entry is ${line.length} chars, gate allows at most ${GATE_RULES.maxChars}`,
    });
  }
  if (line.includes("\n") || line.includes("\r")) {
    failures.push({ rule: "single-line", detail: "entry must be one line" });
  }
  return failures;
}

/** Throw unless the line passes every gate rule. */
export function assertGatePass(line: string): void {
  const failures = gateFailures(line);
  if (failures.length > 0) {
    throw new Error(
      `entry fails the gate: ${failures.map((f) => `${f.rule} (${f.detail})`).join("; ")}`,
    );
  }
}

/**
 * Write the entry line to <outDir>/entry.txt as raw UTF-8 with no
 * trailing newline, then read it back and confirm the bytes match.
 * Returns the number of bytes written.
 */
export function emitEntry(line: string, outDir: string): number {
  assertGatePass(line);
  mkdirSync(outDir, { recursive: true });
  const target = join(outDir, "entry.txt");
  writeFileSync(target, line, "utf8");
  const roundTrip = readFileSync(target, "utf8");
  if (roundTrip !== line) {
    throw new Error("entry.txt on disk does not match the entry line");
  }
  return Buffer.byteLength(line, "utf8");
}

function main(): void {
  const outDir = process.env.OUTPUT_DIR ?? "/output";
  const bytes = emitEntry(ENTRY_LINE, outDir);
  console.log(`wrote ${bytes} bytes to ${join(outDir, "entry.txt")}`);
  console.log(ENTRY_LINE);
}

const entryPoint = process.argv[1] ? resolve(process.argv[1]) : "";
if (entryPoint === fileURLToPath(import.meta.url)) {
  main();
}
