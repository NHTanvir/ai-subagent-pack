import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { loadAgents } from "../src/install.js";
import { lintAgent } from "../src/lint.js";
import { agent } from "./helpers.js";

const rules = (a: ReturnType<typeof agent>, stem?: string) => lintAgent(a, stem).map((i) => i.rule);

describe("lint", () => {
  test("a good agent has no issues", () => {
    expect(lintAgent(agent(), "sample-agent")).toEqual([]);
  });

  test("a reviewer with edit or shell fails", () => {
    const reviewer = agent({
      "sample-agent": "sample-reviewer",
      "[read, search]": "[read, edit, shell]",
    });
    expect(rules(reviewer)).toEqual(["reviewer-read-only", "reviewer-read-only"]);
    const auditor = agent({ "sample-agent": "x-auditor", "[read, search]": "[read, shell]" });
    expect(rules(auditor)).toContain("reviewer-read-only");
  });

  test("a body with a target tool name fails", () => {
    expect(rules(agent({ "Do the sample work.": "Run Bash to check." }))).toContain(
      "no-tool-names",
    );
    expect(rules(agent({ "Do the sample work.": "Call read_file first." }))).toContain(
      "no-tool-names",
    );
    expect(rules(agent({ "Do the sample work.": "Use `Edit` here." }))).toContain("no-tool-names");
    expect(rules(agent({ "Do the sample work.": "Read the file, then edit it." }))).toEqual([]);
  });

  test("description requires Use when and a negative trigger", () => {
    expect(rules(agent({ "Use when a sample is needed.": "A sample helper." }))).toContain(
      "use-when",
    );
    expect(rules(agent({ " Don't use for real work.": "" }))).toContain("negative-trigger");
  });

  test("name must match the file name", () => {
    expect(rules(agent(), "other")).toContain("name-matches-file");
  });

  test("all 24 shipped agents lint clean and have unique names", () => {
    const agents = loadAgents(join(import.meta.dirname, "..", "agents"));
    expect(agents).toHaveLength(24);
    expect(new Set(agents.map((a) => a.name)).size).toBe(24);
    for (const a of agents) expect(lintAgent(a, a.name)).toEqual([]);
  });
});
