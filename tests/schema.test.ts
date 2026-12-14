import { describe, expect, test } from "vitest";
import { AgentError, parseAgent } from "../src/schema.js";
import { GOOD } from "./helpers.js";

describe("neutral schema", () => {
  test("parses a valid agent", () => {
    const agent = parseAgent(GOOD);
    expect(agent).toMatchObject({
      name: "sample-agent",
      capabilities: ["read", "search"],
      maxTurns: 10,
    });
    expect(agent.body).toBe("Do the sample work.");
  });

  test("rejects an unknown key", () => {
    expect(() => parseAgent(GOOD.replace("tier:", "color: red\ntier:"))).toThrow(
      /unknown key 'color'/,
    );
  });

  test("rejects bad names, capabilities, tiers and turns", () => {
    expect(() => parseAgent(GOOD.replace("sample-agent", "Bad_Name"))).toThrow(AgentError);
    expect(() => parseAgent(GOOD.replace("[read, search]", "[read, fly]"))).toThrow(
      /unknown capability/,
    );
    expect(() => parseAgent(GOOD.replace("[read, search]", "[]"))).toThrow(/non-empty/);
    expect(() => parseAgent(GOOD.replace("[read, search]", "[read, read]"))).toThrow(/duplicate/);
    expect(() => parseAgent(GOOD.replace("balanced", "huge"))).toThrow(/tier must be/);
    expect(() => parseAgent(GOOD.replace("max_turns: 10", "max_turns: 0"))).toThrow(/max_turns/);
  });

  test("rejects missing frontmatter, bad YAML and an empty body", () => {
    expect(() => parseAgent("just text")).toThrow(/missing YAML frontmatter/);
    expect(() => parseAgent("---\nname: [oops\n---\nbody")).toThrow(/invalid YAML/);
    expect(() => parseAgent(GOOD.replace("Do the sample work.", ""))).toThrow(/body is empty/);
  });
});
