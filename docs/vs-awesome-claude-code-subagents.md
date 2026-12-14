# ai-subagent-pack vs awesome-claude-code-subagents

[VoltAgent/awesome-claude-code-subagents](https://github.com/VoltAgent/awesome-claude-code-subagents) is a much larger collection. Choose by what you need.

| | ai-subagent-pack | awesome-claude-code-subagents |
|---|---|---|
| Agents | 24 | 161 in 10 categories |
| Targets | Claude Code and Gemini CLI | Claude Code |
| Source | One neutral file per agent, compiled per target | Claude-format files |
| Reviewer tools | Read-only, enforced by lint | Per-file choice |
| Install | `npx` from a versioned package, Windows supported | Claude plugins, copying files, or a bash installer |
| Update | Hash manifest, skips files you edited | Re-copy |
| Tests | Golden files, key checks, drift check | Not described |

Use ai-subagent-pack for a small least-privilege set that installs the same way in both CLIs on any OS. Use VoltAgent's collection for the widest Claude-only catalogue and per-category plugins.
