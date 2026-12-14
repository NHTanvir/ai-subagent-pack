# How do I add custom subagents to Gemini CLI?

1. Put one Markdown file per agent in `.gemini/agents/` in your project (or the user folder for your Gemini CLI version).
2. Start the file with YAML frontmatter that has `kind: local`, a `name`, a `description` and a `tools` list. Use only the keys listed in [gemini-agent-format.md](gemini-agent-format.md).
3. Write the agent's instructions as the Markdown body.
4. Restart `gemini`.

To skip writing the files by hand:

```bash
npx ai-subagent-pack@0.1 install --agent gemini --scope project
```

The same neutral source also installs into Claude Code with `--agent claude`.

Use Gemini tool names in `tools` (`read_file`, `grep_search`, `run_shell_command`), not Claude's (`Read`, `Grep`, `Bash`).
