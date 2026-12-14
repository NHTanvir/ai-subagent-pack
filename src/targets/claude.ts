import { stringify } from "yaml";
import type { Agent, Tier } from "../schema.js";
import { toolsFor } from "../toolmap.js";

const MODEL: Record<Tier, string> = { fast: "haiku", balanced: "sonnet", deep: "opus" };

export function line(key: string, value: unknown): string {
  return stringify({ [key]: value }, { lineWidth: 0 }).trimEnd();
}

export function compileClaude(agent: Agent): string {
  const lines = [
    line("name", agent.name),
    line("description", agent.description),
    `tools: ${toolsFor("claude", agent.capabilities).join(", ")}`,
  ];
  if (agent.tier) lines.push(`model: ${MODEL[agent.tier]}`);
  return `---\n${lines.join("\n")}\n---\n\n${agent.body}\n`;
}
