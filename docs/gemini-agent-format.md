# Gemini CLI agent file format used by this pack

Output files for Gemini CLI use only these frontmatter keys, taken from Gemini CLI's agent definition schema:

`kind`, `name`, `description`, `display_name`, `tools`, `mcp_servers`, `model`, `temperature`, `max_turns`, `timeout_mins`.

This pack writes `kind: local`, `name`, `description`, `tools` (a list of Gemini tool names) and, when the source sets it, `max_turns`. It never writes `model`, so the agent inherits the main model. The Markdown body is the agent's prompt.

A test (`gemini output uses only strict keys for every agent`) checks every generated file against the key list above.

Not confirmed yet: the user-scope folder `~/.gemini/agents/`, and whether a settings flag is needed to enable local agents in your Gemini CLI version. Check your version's documentation.
