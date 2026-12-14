import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Agent, parseAgent } from "../src/schema.js";

export const GOOD = `---
name: sample-agent
description: Use when a sample is needed. Don't use for real work.
capabilities: [read, search]
tier: balanced
max_turns: 10
---
Do the sample work.
`;

export const tmp = (): string => mkdtempSync(join(tmpdir(), "asp-"));

export const agent = (overrides: Record<string, string> = {}): Agent => {
  let text = GOOD;
  for (const [from, to] of Object.entries(overrides)) text = text.replace(from, to);
  return parseAgent(text);
};

export function sandbox(): { cwd: string; home: string } {
  const root = tmp();
  const cwd = join(root, "project");
  const home = join(root, "home");
  mkdirSync(cwd);
  mkdirSync(home);
  return { cwd, home };
}

export const write = (path: string, text: string): void => writeFileSync(path, text);
