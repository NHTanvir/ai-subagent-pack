import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { parse } from "yaml";
import { compile } from "../src/compile.js";
import { loadAgents } from "../src/install.js";
import { parseAgent } from "../src/schema.js";
import { GEMINI_KEYS } from "../src/targets/gemini.js";
import { toolsFor } from "../src/toolmap.js";

const root = join(import.meta.dirname, "..");
const source = (name: string) =>
  parseAgent(readFileSync(join(root, "agents", `${name}.md`), "utf8"));
const golden = (target: string, name: string) =>
  readFileSync(join(import.meta.dirname, "golden", target, `${name}.md`), "utf8");

describe("compiled output", () => {
  test("claude golden code-reviewer has least-privilege tools", () => {
    const text = compile(source("code-reviewer"), "claude");
    expect(text).toBe(golden("claude", "code-reviewer"));
    expect(text).toContain("tools: Read, Grep, Glob\n");
  });

  test("claude golden debugger", () => {
    expect(compile(source("debugger"), "claude")).toBe(golden("claude", "debugger"));
  });

  test("gemini goldens", () => {
    expect(compile(source("code-reviewer"), "gemini")).toBe(golden("gemini", "code-reviewer"));
    expect(compile(source("debugger"), "gemini")).toBe(golden("gemini", "debugger"));
  });

  test("gemini output uses only strict keys for every agent", () => {
    for (const agent of loadAgents(join(root, "agents"))) {
      const front = compile(agent, "gemini").split("---")[1] ?? "";
      const keys = Object.keys(parse(front) as object);
      for (const key of keys) expect(GEMINI_KEYS as readonly string[]).toContain(key);
      expect(keys).not.toContain("model");
    }
  });

  test("gemini tool names come from the map", () => {
    const front = parse(compile(source("debugger"), "gemini").split("---")[1] ?? "") as {
      tools: string[];
    };
    expect(front.tools).toEqual(toolsFor("gemini", ["read", "search", "edit", "shell"]));
    expect(front.tools).toContain("run_shell_command");
  });

  test("claude maps the tier to a model and omits it when unset", () => {
    expect(compile(source("security-auditor"), "claude")).toContain("model: opus");
    const bare = parseAgent(
      "---\nname: x\ndescription: Use when x. Don't use for y.\ncapabilities: [read]\n---\nbody",
    );
    expect(compile(bare, "claude")).not.toContain("model:");
  });

  test("descriptions with colons stay valid YAML", () => {
    const tricky = parseAgent(
      '---\nname: x\ndescription: "Use when a: b and c # d. Don\'t use for y."\ncapabilities: [read]\n---\nbody',
    );
    for (const target of ["claude", "gemini"] as const) {
      const front = parse(compile(tricky, target).split("---")[1] ?? "") as { description: string };
      expect(front.description).toBe(tricky.description);
    }
  });
});
