import { parse } from "yaml";

export const CAPABILITIES = ["read", "search", "edit", "shell", "web"] as const;
export type Capability = (typeof CAPABILITIES)[number];
export const TIERS = ["fast", "balanced", "deep"] as const;
export type Tier = (typeof TIERS)[number];

export interface Agent {
  name: string;
  description: string;
  capabilities: Capability[];
  tier?: Tier;
  maxTurns?: number;
  body: string;
}

const ALLOWED_KEYS = new Set(["name", "description", "capabilities", "tier", "max_turns"]);
const NAME = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

export class AgentError extends Error {}

export function parseAgent(text: string, file = "agent"): Agent {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  if (!match) throw new AgentError(`${file}: missing YAML frontmatter`);
  let meta: unknown;
  try {
    meta = parse(match[1] ?? "");
  } catch (error) {
    throw new AgentError(`${file}: invalid YAML: ${(error as Error).message}`);
  }
  if (typeof meta !== "object" || meta === null || Array.isArray(meta)) {
    throw new AgentError(`${file}: frontmatter must be a mapping`);
  }
  const record = meta as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!ALLOWED_KEYS.has(key)) throw new AgentError(`${file}: unknown key '${key}'`);
  }
  const { name, description, capabilities, tier, max_turns: maxTurns } = record;
  if (typeof name !== "string" || !NAME.test(name) || name.length > 40) {
    throw new AgentError(`${file}: name must be lowercase kebab-case, at most 40 characters`);
  }
  if (typeof description !== "string" || description.trim() === "") {
    throw new AgentError(`${file}: description is required`);
  }
  if (!Array.isArray(capabilities) || capabilities.length === 0) {
    throw new AgentError(`${file}: capabilities must be a non-empty list`);
  }
  for (const item of capabilities) {
    if (!CAPABILITIES.includes(item as Capability)) {
      throw new AgentError(`${file}: unknown capability '${String(item)}'`);
    }
  }
  if (new Set(capabilities).size !== capabilities.length) {
    throw new AgentError(`${file}: duplicate capability`);
  }
  if (tier !== undefined && !TIERS.includes(tier as Tier)) {
    throw new AgentError(`${file}: tier must be one of ${TIERS.join(", ")}`);
  }
  if (
    maxTurns !== undefined &&
    !(Number.isInteger(maxTurns) && (maxTurns as number) >= 1 && (maxTurns as number) <= 100)
  ) {
    throw new AgentError(`${file}: max_turns must be an integer from 1 to 100`);
  }
  const body = (match[2] ?? "").trim();
  if (body === "") throw new AgentError(`${file}: the prompt body is empty`);
  return {
    name,
    description: description.trim(),
    capabilities: capabilities as Capability[],
    tier: tier as Tier | undefined,
    maxTurns: maxTurns as number | undefined,
    body,
  };
}
