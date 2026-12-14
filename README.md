# ai-subagent-pack — Claude Code subagents and Gemini CLI subagents from one source

24 focused coding subagents, written once and installed natively into Claude Code or Gemini CLI with one cross-platform command.

```bash
npx ai-subagent-pack@0.1 install --agent claude --scope project
npx ai-subagent-pack@0.1 install --agent gemini --scope project
```

Each subagent is one neutral Markdown file in `agents/`. A compiler turns it into the Claude Code file (`.claude/agents/<name>.md`) or the Gemini CLI file (`.gemini/agents/<name>.md`), using only the frontmatter keys and tool names each CLI uses. The compiled files are committed in `dist/claude/` and `dist/gemini/` if you would rather copy them by hand.

## Why this one

- **Write once, run in two agents.** Neutral source, two native outputs.
- **Least privilege, enforced by lint.** Agents declare capabilities (`read`, `search`, `edit`, `shell`, `web`). Lint fails any `*-reviewer` or `*-auditor` that asks for `edit` or `shell`. The reviewers here cannot change files.
- **Pinned and cross-platform.** No `curl` from `main`. The installer ships in the versioned npm package and runs on Windows, macOS and Linux with Node 22 or newer.
- **Safe update and uninstall.** A manifest (`.ai-subagent-pack.json`) stores a sha256 per installed file. `update` skips files you edited and lists them. `uninstall` removes only files it installed.
- **Tested output.** Golden-file tests for each target, a test that Gemini output uses only allowed keys, and a CI check that `dist/` matches the build.
- **24 reviewed roles.** Small enough to read in one sitting. Every description starts with "Use when" and names a "Don't use for" case.

## Commands

```
ai-subagent-pack list
ai-subagent-pack install   --agent claude|gemini [--scope user|project] [--only a,b] [--force]
ai-subagent-pack update    --agent claude|gemini [--scope user|project] [--only a,b]
ai-subagent-pack uninstall --agent claude|gemini [--scope user|project] [--force]
ai-subagent-pack build [--check]     # agents/ -> dist/claude, dist/gemini
ai-subagent-pack lint
```

| Target | `--scope project` | `--scope user` |
|---|---|---|
| Claude Code | `.claude/agents/` | `~/.claude/agents/` |
| Gemini CLI | `.gemini/agents/` | `~/.gemini/agents/` (not confirmed, see below) |

Install never overwrites a file you created yourself unless you pass `--force`. After installing, restart the CLI (Claude Code also has `/agents`).

## The 24 subagents

| Agent | Capabilities | Use when |
|---|---|---|
| `code-reviewer` | read, search | a diff or PR needs a correctness and regression review |
| `security-auditor` | read, search | code needs a security review |
| `test-writer` | read, search, edit, shell | code needs tests written and run |
| `debugger` | read, search, edit, shell | a failure has an unknown cause |
| `refactorer` | read, search, edit, shell | code needs restructuring without behaviour change |
| `docs-writer` | read, search, edit | code needs documentation |
| `api-designer` | read, search | an API needs a design proposal |
| `sql-reviewer` | read, search | SQL or schema changes need review |
| `migration-planner` | read, search | a migration needs a step-by-step plan with rollback |
| `dependency-upgrader` | read, search, edit, shell | one dependency must be upgraded |
| `perf-investigator` | read, search, shell | something is slow and needs measuring |
| `accessibility-reviewer` | read, search | a UI change needs an accessibility review |
| `git-historian` | read, search, shell | you need to know why code looks as it does |
| `pr-describer` | read, search, shell | a branch needs a PR title and description |
| `changelog-writer` | read, search, edit, shell | a release needs changelog entries |
| `incident-summarizer` | read, search | incident material needs a timeline and summary |
| `ci-fixer` | read, search, edit, shell | a CI job is failing |
| `type-fixer` | read, search, edit, shell | the type checker reports errors |
| `dead-code-finder` | read, search | you want a list of unused code |
| `config-reviewer` | read, search | build or deploy configuration needs review |
| `i18n-checker` | read, search | text needs an internationalisation check |
| `log-analyzer` | read, search, shell | a large log must be searched |
| `spec-writer` | read, search, edit | a feature idea needs a written spec |
| `onboarding-guide` | read, search | a newcomer needs a tour of the codebase |

Capabilities map to tools per target:

| Capability | Claude Code | Gemini CLI |
|---|---|---|
| read | `Read` | `read_file`, `read_many_files` |
| search | `Grep`, `Glob` | `grep_search`, `glob`, `list_directory` |
| edit | `Edit`, `Write` | `replace`, `write_file` |
| shell | `Bash` | `run_shell_command` |
| web | `WebFetch`, `WebSearch` | `web_fetch`, `google_web_search` |

## Write your own

Add `agents/<name>.md`:

```markdown
---
name: code-reviewer
description: Use when a diff or PR needs a correctness and regression review. Don't use for writing fixes.
capabilities: [read, search]
tier: balanced          # claude: sonnet; gemini: omitted (inherits the main model)
max_turns: 15           # gemini only
---
Review the current changes. Report findings in severity order with file:line, why it breaks, and a fix hint.
Never modify files.
```

Allowed keys: `name`, `description`, `capabilities`, `tier` (`fast`, `balanced`, `deep`), `max_turns`. Unknown keys fail. Then run `npm run build && node lib/cli.js lint && node lib/cli.js build`.

## Tested with

- Unit and golden tests on Node 22, 24 and 26, Linux, macOS and Windows (CI).
- Not yet checked against a live Gemini CLI that supports subagents: the local Gemini CLI available while building this (0.1.18) did not run a headless check, so whether Gemini loads every file, and whether `~/.gemini/agents/` is the right user path, still needs a manual check. Until then the Gemini output follows the key list in [docs/gemini-agent-format.md](docs/gemini-agent-format.md).

## For coding agents

```
Delegate reviews to the `code-reviewer` subagent (read-only); delegate fixes to `refactorer`.
Subagents live in .claude/agents/ (Claude Code) or .gemini/agents/ (Gemini CLI); do not edit them in place.
Update with: npx ai-subagent-pack update --agent <claude|gemini> --scope project
```

## Docs

- [How do I add custom subagents to Gemini CLI?](docs/add-subagents-to-gemini-cli.md)
- ["Invalid agent definition: Missing mandatory YAML frontmatter"](docs/invalid-agent-definition.md)
- [Why won't my Claude subagent load in Gemini CLI?](docs/claude-subagent-in-gemini.md)
- [Which tools should a code-review subagent have?](docs/code-review-subagent-tools.md)
- [How do I update subagents without losing my edits?](docs/update-without-losing-edits.md)
- [ai-subagent-pack vs awesome-claude-code-subagents](docs/vs-awesome-claude-code-subagents.md)

## What this is not

No 100-agent catalogue or category plugins, no agents that spawn other agents, no MCP server configuration, no model calls or API keys, and no OpenCode, Codex or Copilot adapters until their formats are checked.

## Development

```bash
npm ci
npm run check           # biome, tsc, vitest
npm run build           # tsup -> lib/
node lib/cli.js build   # regenerate dist/
```

MIT licensed.
