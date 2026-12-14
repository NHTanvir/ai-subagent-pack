import type { Agent } from "./schema.js";

const UNAMBIGUOUS = [
  "Bash",
  "Grep",
  "Glob",
  "WebFetch",
  "WebSearch",
  "read_file",
  "read_many_files",
  "grep_search",
  "list_directory",
  "write_file",
  "run_shell_command",
  "web_fetch",
  "google_web_search",
];
const AMBIGUOUS = ["Read", "Write", "Edit", "replace", "glob"];

export interface LintIssue {
  agent: string;
  rule: string;
  message: string;
}

export function lintAgent(agent: Agent, fileStem?: string): LintIssue[] {
  const issues: LintIssue[] = [];
  const add = (rule: string, message: string) => issues.push({ agent: agent.name, rule, message });
  if (fileStem !== undefined && fileStem !== agent.name) {
    add("name-matches-file", `name '${agent.name}' must equal the file name '${fileStem}'`);
  }
  if (!agent.description.startsWith("Use when")) {
    add("use-when", "description must start with 'Use when'");
  }
  if (!/\b(Don't|Do not) use\b/.test(agent.description)) {
    add("negative-trigger", "description must name a negative trigger ('Don't use for ...')");
  }
  if (/-(reviewer|auditor)$/.test(agent.name)) {
    for (const forbidden of ["edit", "shell"] as const) {
      if (agent.capabilities.includes(forbidden)) {
        add("reviewer-read-only", `${agent.name} must not have the '${forbidden}' capability`);
      }
    }
  }
  for (const tool of UNAMBIGUOUS) {
    if (new RegExp(`\\b${tool}\\b`).test(agent.body)) {
      add("no-tool-names", `body names the target tool '${tool}'; use plain words`);
    }
  }
  for (const tool of AMBIGUOUS) {
    if (agent.body.includes(`\`${tool}\``)) {
      add("no-tool-names", `body names the target tool '${tool}'; use plain words`);
    }
  }
  return issues;
}
