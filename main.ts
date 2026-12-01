// Monday Morning Commit Message — make.fun entry
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ENTRY_LINE =
  "fix(deps): pin is-weekday@1.0.4 after 1.0.5 moved Mondays to the Enterprise tier and returned HTTP 402";

// The sealed gate accepts 1..200 characters; keep a hard margin below it.
export const GATE_MAX_CHARS = 200;

export const GATE_RULES = {
  minChars: 1,
  maxChars: GATE_MAX_CHARS,
  singleLine: true,
} as const;

export type GateFailure = {
  rule: string;
  detail: string;
};

/** Return every gate rule the line breaks, or an empty list when it passes. */
export function gateFailures(line: string): GateFailure[] {
  const failures: GateFailure[] = [];
  // The gate counts UTF-8 bytes, not UTF-16 code units.
  const bytes = Buffer.byteLength(line, "utf8");
  if (bytes < GATE_RULES.minChars || line.trim().length === 0) {
    failures.push({ rule: "non-blank", detail: "entry must not be blank" });
  }
  if (bytes > GATE_RULES.maxChars) {
    failures.push({
      rule: "max-chars",
      detail: `entry is ${bytes} UTF-8 bytes, gate allows at most ${GATE_RULES.maxChars}`,
    });
  }
  if (
    line.includes("\n") ||
    line.includes("\r") ||
    line.includes("\u2028") ||
    line.includes("\u2029")
  ) {
    failures.push({ rule: "single-line", detail: "entry must be one line" });
  }
  if (line !== line.trim()) {
    failures.push({
      rule: "no-surrounding-whitespace",
      detail: "entry must not start or end with whitespace",
    });
  }
  if (/[\u0000-\u001f\u007f]/.test(line)) {
    failures.push({
      rule: "no-control-chars",
      detail: "entry must not contain control characters",
    });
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

export function main(): void {
  const outDir = process.env.OUTPUT_DIR ?? "/output";
  const bytes = emitEntry(ENTRY_LINE, outDir);
  console.log(`wrote ${bytes} bytes to ${join(outDir, "entry.txt")}`);
  console.log(ENTRY_LINE);
}

export default main;

// Compare canonical (symlink-resolved) paths so a symlinked sandbox
// mount cannot silently skip main(); fall back to lexical paths.
function isEntryPoint(): boolean {
  const argvPath = process.argv[1];
  if (!argvPath) return false;
  try {
    return (
      realpathSync(argvPath) === realpathSync(fileURLToPath(import.meta.url))
    );
  } catch {
    return resolve(argvPath) === fileURLToPath(import.meta.url);
  }
}

if (isEntryPoint()) {
  main();
}
