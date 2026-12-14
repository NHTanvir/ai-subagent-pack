import type { Agent } from "./schema.js";
import { compileClaude } from "./targets/claude.js";
import { compileGemini } from "./targets/gemini.js";
import type { Target } from "./toolmap.js";

export function compile(agent: Agent, target: Target): string {
  return target === "claude" ? compileClaude(agent) : compileGemini(agent);
}
