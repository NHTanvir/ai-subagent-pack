# Why won't my Claude subagent load in Gemini CLI?

Claude Code and Gemini CLI both read Markdown files with YAML frontmatter, but the contents differ.

| | Claude Code | Gemini CLI |
|---|---|---|
| Folder | `.claude/agents/` | `.gemini/agents/` |
| `tools` | comma string: `Read, Grep, Glob` | list: `read_file`, `grep_search`, `glob` |
| Tool names | `Read`, `Grep`, `Bash` | `read_file`, `grep_search`, `run_shell_command` |
| Extra keys | `model: sonnet` and others | a fixed key list, other keys are rejected |

So a Claude file copied as-is has the wrong folder, the wrong tool names and possibly keys Gemini rejects.

`ai-subagent-pack` keeps one neutral file and compiles it for each CLI with the right names and keys.
