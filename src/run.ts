import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { compile } from "./compile.js";
import { install, loadAgents, type Report, type Scope, uninstall, update } from "./install.js";
import { lintAgent } from "./lint.js";
import { AgentError, parseAgent } from "./schema.js";
import { TARGETS, type Target } from "./toolmap.js";

export const PACKAGE_ROOT = fileURLToPath(new URL("..", import.meta.url));

export interface Io {
  out: (text: string) => void;
  err: (text: string) => void;
  cwd: string;
  home: string;
  root: string;
}

export const defaultIo = (): Io => ({
  out: (text) => process.stdout.write(`${text}\n`),
  err: (text) => process.stderr.write(`${text}\n`),
  cwd: process.cwd(),
  home: homedir(),
  root: PACKAGE_ROOT,
});

const USAGE = `ai-subagent-pack <command> [options]

Commands:
  list                      list the subagents
  install                   install into Claude Code or Gemini CLI
  update                    refresh installed files, skipping ones you edited
  uninstall                 remove only the files this tool installed
  build [--check]           compile agents/ to dist/claude and dist/gemini
  lint                      check the agent sources

Options:
  --agent claude|gemini     target CLI (install, update, uninstall)
  --scope user|project      default: project
  --only a,b                limit to these subagents
  --force                   replace files you created / remove edited files`;

const HINT: Record<Target, string> = {
  claude: "Restart Claude Code or run /agents to load them.",
  gemini: "Restart gemini to load them.",
};

function printReport(io: Io, verb: string, report: Report, target: Target): void {
  for (const file of report.written) io.out(`${verb} ${file}`);
  for (const file of report.removed) io.out(`removed ${file}`);
  for (const { file, reason } of report.skipped) io.out(`skipped ${file}: ${reason}`);
  io.out(`${report.dir}`);
  if (report.written.length) io.out(HINT[target]);
}

export function run(argv: string[], io: Io = defaultIo()): number {
  let parsed: ReturnType<typeof parseArgs>;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        agent: { type: "string" },
        scope: { type: "string", default: "project" },
        only: { type: "string" },
        force: { type: "boolean", default: false },
        check: { type: "boolean", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
    });
  } catch (error) {
    io.err((error as Error).message);
    return 2;
  }
  const [command] = parsed.positionals;
  const { values } = parsed;
  if (!command || values.help) {
    io.out(USAGE);
    return command || values.help ? 0 : 2;
  }
  const agentsPath = join(io.root, "agents");
  try {
    if (command === "lint") return lint(agentsPath, io);
    const agents = loadAgents(agentsPath);
    if (command === "list") {
      for (const agent of agents) {
        io.out(
          `${agent.name.padEnd(22)} ${agent.capabilities.join(",").padEnd(26)} ${agent.description}`,
        );
      }
      return 0;
    }
    if (command === "build") return build(agents, io, values.check === true);
    if (command === "install" || command === "update" || command === "uninstall") {
      const target = values.agent as string | undefined;
      if (!target || !TARGETS.includes(target as Target)) {
        io.err("--agent must be claude or gemini");
        return 2;
      }
      const scope = values.scope as string;
      if (scope !== "user" && scope !== "project") {
        io.err("--scope must be user or project");
        return 2;
      }
      const options = {
        target: target as Target,
        scope: scope as Scope,
        agents,
        cwd: io.cwd,
        home: io.home,
        only:
          typeof values.only === "string" ? values.only.split(",").map((s) => s.trim()) : undefined,
        force: values.force === true,
      };
      const action = { install, update, uninstall }[command];
      const report = action(options);
      printReport(io, command === "install" ? "installed" : "updated", report, options.target);
      return 0;
    }
    io.err(`unknown command '${command}'\n${USAGE}`);
    return 2;
  } catch (error) {
    io.err(`error: ${(error as Error).message}`);
    return 1;
  }
}

function lint(agentsPath: string, io: Io): number {
  let problems = 0;
  const files = readdirSync(agentsPath)
    .filter((file) => file.endsWith(".md"))
    .sort();
  for (const file of files) {
    try {
      const agent = parseAgent(readFileSync(join(agentsPath, file), "utf8"), file);
      for (const issue of lintAgent(agent, file.replace(/\.md$/, ""))) {
        io.out(`${file}: [${issue.rule}] ${issue.message}`);
        problems++;
      }
    } catch (error) {
      if (!(error instanceof AgentError)) throw error;
      io.out(error.message);
      problems++;
    }
  }
  io.out(`${files.length} agents checked, ${problems} problems`);
  return problems ? 1 : 0;
}

export function buildOutputs(agents: ReturnType<typeof loadAgents>): Map<string, string> {
  const outputs = new Map<string, string>();
  for (const target of TARGETS) {
    for (const agent of agents)
      outputs.set(join("dist", target, `${agent.name}.md`), compile(agent, target));
  }
  return outputs;
}

function build(agents: ReturnType<typeof loadAgents>, io: Io, check: boolean): number {
  const outputs = buildOutputs(agents);
  if (check) {
    const stale: string[] = [];
    for (const [path, text] of outputs) {
      const full = join(io.root, path);
      if (!existsSync(full) || readFileSync(full, "utf8") !== text) stale.push(path);
    }
    for (const target of TARGETS) {
      const dir = join(io.root, "dist", target);
      if (!existsSync(dir)) continue;
      for (const file of readdirSync(dir)) {
        const path = join("dist", target, file);
        if (!outputs.has(path)) stale.push(path);
      }
    }
    for (const path of stale) io.out(`out of date: ${path}`);
    return stale.length ? 1 : 0;
  }
  for (const target of TARGETS)
    rmSync(join(io.root, "dist", target), { recursive: true, force: true });
  for (const [path, text] of outputs) {
    const full = join(io.root, path);
    mkdirSync(join(full, ".."), { recursive: true });
    writeFileSync(full, text);
  }
  io.out(`built ${outputs.size} files into dist/`);
  return 0;
}
