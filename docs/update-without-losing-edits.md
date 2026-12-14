# How do I update subagents without losing my edits?

`ai-subagent-pack` writes `.ai-subagent-pack.json` next to the installed agents. It records a sha256 for each file it wrote.

```bash
npx ai-subagent-pack@0.1 update --agent claude --scope project
```

- A file whose hash still matches is replaced with the new version.
- A file you edited is skipped and listed as "edited by you, left untouched".
- A file you created with the same name as a new agent is never overwritten.
- `uninstall` removes only files in the manifest, and keeps edited ones unless you pass `--force`.

To keep your changes and still get updates, copy the agent to a new name and edit the copy.
