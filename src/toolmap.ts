import type { Capability } from "./schema.js";

export type Target = "claude" | "gemini";
export const TARGETS: Target[] = ["claude", "gemini"];

export const TOOL_MAP: Record<Target, Record<Capability, string[]>> = {
  claude: {
    read: ["Read"],
    search: ["Grep", "Glob"],
    edit: ["Edit", "Write"],
    shell: ["Bash"],
    web: ["WebFetch", "WebSearch"],
  },
  gemini: {
    read: ["read_file", "read_many_files"],
    search: ["grep_search", "glob", "list_directory"],
    edit: ["replace", "write_file"],
    shell: ["run_shell_command"],
    web: ["web_fetch", "google_web_search"],
  },
};

export function toolsFor(target: Target, capabilities: Capability[]): string[] {
  return capabilities.flatMap((capability) => TOOL_MAP[target][capability]);
}
