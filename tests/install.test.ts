import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import {
  agentsDir,
  install,
  loadAgents,
  MANIFEST,
  sha256,
  uninstall,
  update,
} from "../src/install.js";
import { agent, sandbox, write } from "./helpers.js";

const a = agent();
const b = agent({ "sample-agent": "other-agent" });

describe("install", () => {
  test("project scope paths for both targets", () => {
    const { cwd, home } = sandbox();
    install({ target: "claude", scope: "project", agents: [a], cwd, home });
    install({ target: "gemini", scope: "project", agents: [a], cwd, home });
    expect(existsSync(join(cwd, ".claude", "agents", "sample-agent.md"))).toBe(true);
    expect(existsSync(join(cwd, ".gemini", "agents", "sample-agent.md"))).toBe(true);
    expect(agentsDir("claude", "user", cwd, home)).toBe(join(home, ".claude", "agents"));
    expect(agentsDir("gemini", "user", cwd, home)).toBe(join(home, ".gemini", "agents"));
  });

  test("manifest stores a sha256 per file", () => {
    const { cwd, home } = sandbox();
    const report = install({ target: "claude", scope: "project", agents: [a], cwd, home });
    const manifest = JSON.parse(readFileSync(join(report.dir, MANIFEST), "utf8"));
    const text = readFileSync(join(report.dir, "sample-agent.md"), "utf8");
    expect(manifest.files["sample-agent.md"]).toBe(sha256(text));
  });

  test("a file you created is not overwritten without force", () => {
    const { cwd, home } = sandbox();
    const dir = agentsDir("claude", "project", cwd, home);
    install({ target: "claude", scope: "project", agents: [b], cwd, home });
    write(join(dir, "sample-agent.md"), "mine");
    const report = install({ target: "claude", scope: "project", agents: [a], cwd, home });
    expect(report.skipped[0]?.file).toBe("sample-agent.md");
    expect(readFileSync(join(dir, "sample-agent.md"), "utf8")).toBe("mine");
    install({ target: "claude", scope: "project", agents: [a], cwd, home, force: true });
    expect(readFileSync(join(dir, "sample-agent.md"), "utf8")).not.toBe("mine");
  });

  test("only filters and rejects unknown names", () => {
    const { cwd, home } = sandbox();
    const report = install({
      target: "claude",
      scope: "project",
      agents: [a, b],
      cwd,
      home,
      only: ["other-agent"],
    });
    expect(report.written).toEqual(["other-agent.md"]);
    expect(() =>
      install({ target: "claude", scope: "project", agents: [a], cwd, home, only: ["nope"] }),
    ).toThrow(/unknown agent/);
  });

  test("update skips a user-edited file and leaves it untouched", () => {
    const { cwd, home } = sandbox();
    const report = install({ target: "claude", scope: "project", agents: [a, b], cwd, home });
    const edited = join(report.dir, "sample-agent.md");
    write(edited, `${readFileSync(edited, "utf8")}\nMy own note.\n`);
    const changed = agent({ "Do the sample work.": "Do newer work." });
    const changedB = agent({
      "sample-agent": "other-agent",
      "Do the sample work.": "Do newer work.",
    });
    const result = update({
      target: "claude",
      scope: "project",
      agents: [changed, changedB],
      cwd,
      home,
    });
    expect(result.skipped).toEqual([
      { file: "sample-agent.md", reason: "edited by you, left untouched" },
    ]);
    expect(readFileSync(edited, "utf8")).toContain("My own note.");
    expect(result.written).toEqual(["other-agent.md"]);
    expect(readFileSync(join(report.dir, "other-agent.md"), "utf8")).toContain("Do newer work.");
  });

  test("update installs agents added to the pack and errors when nothing is installed", () => {
    const { cwd, home } = sandbox();
    expect(() => update({ target: "claude", scope: "project", agents: [a], cwd, home })).toThrow(
      /nothing installed/,
    );
    install({ target: "claude", scope: "project", agents: [a], cwd, home });
    const result = update({ target: "claude", scope: "project", agents: [a, b], cwd, home });
    expect(result.written).toEqual(["other-agent.md"]);
  });

  test("uninstall removes only manifest files", () => {
    const { cwd, home } = sandbox();
    const report = install({ target: "claude", scope: "project", agents: [a], cwd, home });
    write(join(report.dir, "mine.md"), "keep me");
    const result = uninstall({ target: "claude", scope: "project", cwd, home });
    expect(result.removed).toEqual(["sample-agent.md"]);
    expect(readdirSync(report.dir)).toEqual(["mine.md"]);
  });

  test("uninstall keeps edited files unless forced", () => {
    const { cwd, home } = sandbox();
    const report = install({ target: "gemini", scope: "project", agents: [a], cwd, home });
    write(join(report.dir, "sample-agent.md"), "edited");
    const kept = uninstall({ target: "gemini", scope: "project", cwd, home });
    expect(kept.skipped).toHaveLength(1);
    expect(existsSync(join(report.dir, "sample-agent.md"))).toBe(true);
    uninstall({ target: "gemini", scope: "project", cwd, home, force: true });
    expect(existsSync(join(report.dir, "sample-agent.md"))).toBe(false);
  });

  test("loadAgents reads a folder", () => {
    const { cwd } = sandbox();
    write(
      join(cwd, "x.md"),
      "---\nname: x\ndescription: Use when x. Don't use for y.\ncapabilities: [read]\n---\nbody",
    );
    expect(loadAgents(cwd).map((x) => x.name)).toEqual(["x"]);
  });
});
