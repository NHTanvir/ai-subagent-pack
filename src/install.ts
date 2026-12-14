import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { compile } from "./compile.js";
import { type Agent, parseAgent } from "./schema.js";
import type { Target } from "./toolmap.js";

export const MANIFEST = ".ai-subagent-pack.json";
export type Scope = "user" | "project";

export interface Manifest {
  version: number;
  agent: Target;
  files: Record<string, string>;
}

export interface Report {
  written: string[];
  skipped: { file: string; reason: string }[];
  removed: string[];
  dir: string;
}

export interface Options {
  target: Target;
  scope: Scope;
  agents: Agent[];
  cwd?: string;
  home?: string;
  only?: string[];
  force?: boolean;
}

export const sha256 = (text: string): string => createHash("sha256").update(text).digest("hex");

export function agentsDir(target: Target, scope: Scope, cwd: string, home: string): string {
  const base = scope === "user" ? home : cwd;
  return join(base, target === "claude" ? ".claude" : ".gemini", "agents");
}

export function loadAgents(dir: string): Agent[] {
  return readdirSync(dir)
    .filter((file) => file.endsWith(".md"))
    .sort()
    .map((file) => parseAgent(readFileSync(join(dir, file), "utf8"), file));
}

function readManifest(dir: string, target: Target): Manifest {
  const path = join(dir, MANIFEST);
  if (!existsSync(path)) return { version: 1, agent: target, files: {} };
  return JSON.parse(readFileSync(path, "utf8")) as Manifest;
}

function saveManifest(dir: string, manifest: Manifest): void {
  const files = Object.fromEntries(
    Object.entries(manifest.files).sort(([a], [b]) => a.localeCompare(b)),
  );
  writeFileSync(join(dir, MANIFEST), `${JSON.stringify({ ...manifest, files }, null, 2)}\n`);
}

function resolve(options: Options) {
  const cwd = options.cwd ?? process.cwd();
  const home = options.home ?? homedir();
  const dir = agentsDir(options.target, options.scope, cwd, home);
  const wanted = options.only?.length ? new Set(options.only) : undefined;
  if (wanted) {
    const known = new Set(options.agents.map((agent) => agent.name));
    const unknown = [...wanted].filter((name) => !known.has(name));
    if (unknown.length) throw new Error(`unknown agent: ${unknown.join(", ")}`);
  }
  const agents = options.agents.filter((agent) => !wanted || wanted.has(agent.name));
  return { dir, agents };
}

export function install(options: Options): Report {
  const { dir, agents } = resolve(options);
  mkdirSync(dir, { recursive: true });
  const manifest = readManifest(dir, options.target);
  const report: Report = { written: [], skipped: [], removed: [], dir };
  for (const agent of agents) {
    const file = `${agent.name}.md`;
    const path = join(dir, file);
    const text = compile(agent, options.target);
    if (existsSync(path) && !(file in manifest.files) && !options.force) {
      report.skipped.push({
        file,
        reason: "a file you created already exists (use --force to replace)",
      });
      continue;
    }
    writeFileSync(path, text);
    manifest.files[file] = sha256(text);
    report.written.push(file);
  }
  saveManifest(dir, manifest);
  return report;
}

export function update(options: Options): Report {
  const { dir, agents } = resolve(options);
  const report: Report = { written: [], skipped: [], removed: [], dir };
  if (!existsSync(join(dir, MANIFEST))) throw new Error(`nothing installed in ${dir}`);
  const manifest = readManifest(dir, options.target);
  for (const agent of agents) {
    const file = `${agent.name}.md`;
    const path = join(dir, file);
    const text = compile(agent, options.target);
    const known = file in manifest.files;
    if (known && existsSync(path) && sha256(readFileSync(path, "utf8")) !== manifest.files[file]) {
      report.skipped.push({ file, reason: "edited by you, left untouched" });
      continue;
    }
    if (!known && existsSync(path)) {
      report.skipped.push({ file, reason: "a file you created already exists" });
      continue;
    }
    if (known && readFileSync(path, "utf8") === text) continue;
    writeFileSync(path, text);
    manifest.files[file] = sha256(text);
    report.written.push(file);
  }
  saveManifest(dir, manifest);
  return report;
}

export function uninstall(options: Omit<Options, "agents">): Report {
  const cwd = options.cwd ?? process.cwd();
  const home = options.home ?? homedir();
  const dir = agentsDir(options.target, options.scope, cwd, home);
  const report: Report = { written: [], skipped: [], removed: [], dir };
  if (!existsSync(join(dir, MANIFEST))) throw new Error(`nothing installed in ${dir}`);
  const manifest = readManifest(dir, options.target);
  for (const [file, hash] of Object.entries(manifest.files)) {
    const path = join(dir, file);
    if (!existsSync(path)) {
      delete manifest.files[file];
      continue;
    }
    if (sha256(readFileSync(path, "utf8")) !== hash && !options.force) {
      report.skipped.push({ file, reason: "edited by you, kept (use --force to remove)" });
      continue;
    }
    rmSync(path);
    delete manifest.files[file];
    report.removed.push(file);
  }
  if (Object.keys(manifest.files).length === 0) rmSync(join(dir, MANIFEST));
  else saveManifest(dir, manifest);
  return report;
}
