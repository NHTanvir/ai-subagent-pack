# "Invalid agent definition: Missing mandatory YAML frontmatter"

Gemini CLI prints this when an agent file does not start with a YAML block between `---` lines, or when the block fails its schema.

Check these in order:

1. The file begins with `---` on line 1 and the frontmatter ends with a second `---` line.
2. The frontmatter has only keys Gemini accepts: `kind`, `name`, `description`, `display_name`, `tools`, `mcp_servers`, `model`, `temperature`, `max_turns`, `timeout_mins`. Claude's `tools: Read, Grep` string form and other Claude-only keys can make it fail.
3. `tools` is a list of Gemini tool names.

Generate correct files from one source:

```bash
npx ai-subagent-pack@0.1 install --agent gemini --scope project
```
