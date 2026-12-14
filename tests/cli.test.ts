import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { type Io, PACKAGE_ROOT, run } from "../src/run.js";
import { sandbox } from "./helpers.js";

function io(): { io: Io; out: string[]; err: string[] } {
  const { cwd, home } = sandbox();
  const out: string[] = [];
  const err: string[] = [];
  return {
    io: { out: (t) => out.push(t), err: (t) => err.push(t), cwd, home, root: PACKAGE_ROOT },
    out,
    err,
  };
}

describe("cli", () => {
  test("list shows all 24 agents", () => {
    const t = io();
    expect(run(["list"], t.io)).toBe(0);
    expect(t.out).toHaveLength(24);
  });

  test("install for gemini then uninstall", () => {
    const t = io();
    expect(run(["install", "--agent", "gemini", "--scope", "project"], t.io)).toBe(0);
    expect(existsSync(join(t.io.cwd, ".gemini", "agents", "code-reviewer.md"))).toBe(true);
    expect(t.out.join("\n")).toContain("Restart gemini");
    expect(run(["uninstall", "--agent", "gemini"], t.io)).toBe(0);
    expect(existsSync(join(t.io.cwd, ".gemini", "agents", "code-reviewer.md"))).toBe(false);
  });

  test("install --only installs one agent", () => {
    const t = io();
    run(["install", "--agent", "claude", "--only", "debugger"], t.io);
    expect(existsSync(join(t.io.cwd, ".claude", "agents", "debugger.md"))).toBe(true);
    expect(existsSync(join(t.io.cwd, ".claude", "agents", "code-reviewer.md"))).toBe(false);
  });

  test("usage errors exit 2 and runtime errors exit 1", () => {
    const t = io();
    expect(run(["install"], t.io)).toBe(2);
    expect(run(["install", "--agent", "codex"], t.io)).toBe(2);
    expect(run(["install", "--agent", "claude", "--scope", "galaxy"], t.io)).toBe(2);
    expect(run(["frobnicate"], t.io)).toBe(2);
    expect(run(["--bogus"], t.io)).toBe(2);
    expect(run(["update", "--agent", "claude"], t.io)).toBe(1);
    expect(run([], t.io)).toBe(2);
    expect(run(["--help"], t.io)).toBe(0);
  });

  test("lint passes on the shipped agents", () => {
    const t = io();
    expect(run(["lint"], t.io)).toBe(0);
    expect(t.out.at(-1)).toBe("24 agents checked, 0 problems");
  });

  test("dist matches build with no drift", () => {
    const t = io();
    expect(run(["build", "--check"], t.io)).toBe(0);
    expect(t.out).toEqual([]);
  });
});
