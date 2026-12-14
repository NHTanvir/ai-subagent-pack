import type { Agent } from "../schema.js";
import { toolsFor } from "../toolmap.js";
import { line } from "./claude.js";

export const GEMINI_KEYS = [
  "kind",
  "name",
  "description",
  "display_name",
  "tools",
  "mcp_servers",
  "model",
  "temperature",
  "max_turns",
  "timeout_mins",
] as const;

export function compileGemini(agent: Agent): string {
  const lines = [
    "kind: local",
    line("name", agent.name),
    line("description", agent.description),
    line("tools", toolsFor("gemini", agent.capabilities)),
  ];
  if (agent.maxTurns) lines.push(`max_turns: ${agent.maxTurns}`);
  return `---\n${lines.join("\n")}\n---\n\n${agent.body}\n`;
}
