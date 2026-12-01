// Tests for the Monday Morning Commit Message entry.
// Run with: node --test test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));

const LINE =
  "fix(deps): pin is-weekday@1.0.4 after 1.0.5 moved Mondays to the Enterprise tier and returned HTTP 402";

function runProgram(outDir, extraEnv = {}) {
  return spawnSync(
    process.execPath,
    ["--experimental-strip-types", "main.ts"],
    {
      cwd: HERE,
      env: { ...process.env, OUTPUT_DIR: outDir, ...extraEnv },
      encoding: "utf8",
    },
  );
}

function scratch() {
  return mkdtempSync(join(tmpdir(), "monday-commit-"));
}

function runWithLine(candidate, outDir) {
  // Build a throwaway copy of main.ts carrying a different ENTRY_LINE
  // to exercise the gate logic without touching the real source.
  const probe = join(scratch(), "probe.ts");
  const source = readFileSync(join(HERE, "main.ts"), "utf8");
  const swapped = source.replace(
    /export const ENTRY_LINE =\n  "[^"]*";/,
    `export const ENTRY_LINE = ${JSON.stringify(candidate)};`,
  );
  assert.notEqual(swapped, source, "probe must actually swap the line");
  writeFileSync(probe, swapped, "utf8");
  return spawnSync(process.execPath, ["--experimental-strip-types", probe], {
    cwd: HERE,
    env: { ...process.env, OUTPUT_DIR: outDir },
    encoding: "utf8",
  });
}

test("the chosen line is 102 characters, inside the 1..200 gate", () => {
  assert.equal(LINE.length, 102);
  assert.ok(LINE.length >= 1 && LINE.length <= 200);
});

test("the line is one Conventional Commits subject, no trailing period", () => {
  assert.match(LINE, /^fix\(deps\): pin is-weekday@1\.0\.4 /);
  assert.equal(LINE.endsWith("."), false);
  assert.equal(LINE.includes("\n"), false);
  assert.equal(LINE.split(" ").length, 15);
});

test("program writes exactly the line, no trailing newline, pure ASCII", () => {
  const dir = scratch();
  const result = runProgram(dir);
  assert.equal(result.status, 0, result.stderr);
  const bytes = readFileSync(join(dir, "entry.txt"));
  assert.equal(bytes.length, 102);
  assert.equal(bytes.toString("utf8"), LINE);
  assert.equal(bytes.at(-1), 0x32, "file must end on the '2' of HTTP 402");
  assert.equal(bytes.includes(0x0a), false);
  assert.equal(bytes.includes(0x0d), false);
  assert.ok([...bytes].every((b) => b < 128));
});

test("program is deterministic: two runs produce identical bytes", () => {
  const first = scratch();
  const second = scratch();
  assert.equal(runProgram(first).status, 0);
  assert.equal(runProgram(second).status, 0);
  assert.deepEqual(
    readFileSync(join(first, "entry.txt")),
    readFileSync(join(second, "entry.txt")),
  );
});

test("stdout carries the line so a human can eyeball it", () => {
  const result = runProgram(scratch());
  assert.equal(result.status, 0, result.stderr);
  assert.ok(result.stdout.includes(LINE));
});

test("gate rejects blank, multi-line, padded, control-char and over-long lines without writing", () => {
  const badLines = [
    "",
    "    ",
    "one\ntwo",
    " padded ",
    "padded\t",
    "bad\u0001line",
    "x".repeat(201),
    "é".repeat(101),
  ];
  for (const bad of badLines) {
    const outDir = scratch();
    const result = runWithLine(bad, outDir);
    assert.notEqual(result.status, 0, `must fail for ${JSON.stringify(bad)}`);
    assert.equal(existsSync(join(outDir, "entry.txt")), false);
  }
});

test("gate accepts a 200-char line at the boundary", () => {
  const edge = "f".repeat(200);
  const outDir = scratch();
  const result = runWithLine(edge, outDir);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(join(outDir, "entry.txt"), "utf8"), edge);
});

test("gate measures UTF-8 bytes, not UTF-16 code units", () => {
  // 100 é's = 100 chars but 200 UTF-8 bytes: exactly at the gate.
  const edge = "é".repeat(100);
  const outDir = scratch();
  const result = runWithLine(edge, outDir);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(join(outDir, "entry.txt"), "utf8"), edge);
});

test("main.ts source contains the exact line and the gate constants", () => {
  const source = readFileSync(join(HERE, "main.ts"), "utf8");
  assert.ok(source.includes(`"${LINE}"`));
  assert.ok(source.includes("GATE_MAX_CHARS = 200"));
  assert.ok(source.includes("emitEntry"));
});
