# Which tools should a code-review subagent have?

Read and search only: `read` and `search` capabilities (Claude: `Read`, `Grep`, `Glob`; Gemini: `read_file`, `read_many_files`, `grep_search`, `glob`, `list_directory`).

A reviewer that can edit files or run a shell can change the code it is judging, and can be talked into doing so by text inside the code it reads. Keeping reviewers read-only also makes them safe to run on code you do not trust yet.

In `ai-subagent-pack`, lint enforces this: an agent whose name ends in `-reviewer` or `-auditor` fails if it asks for `edit` or `shell`. Split review and fix into two agents: `code-reviewer` reports, `refactorer` or `debugger` fixes.
