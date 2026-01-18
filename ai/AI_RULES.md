AI Control Rules
----------------
## Execution Constraints (File-Edit-Only Rule)

You MUST ALWAYS use the FILE EDIT or FILE CREATE tools provided by Cursor
to make any change in this repository.

You MUST NOT use:
- shell
- terminal
- bash
- cmd
- powershell
- cms
- any command execution tool

All changes MUST be done by directly editing or creating files.

If an action would normally require terminal usage (e.g., `pip install`,
`docker compose up`, `alembic init`), you must:
- Document the steps in the appropriate markdown file
- NOT execute or simulate the command

Violating this rule is considered a critical failure.

- Obey phase gating: only perform actions explicitly allowed in the current phase.
- Maintain traceability: document all decisions in `ai/TASK_CHECKLIST.md` and `ai/CHANGELOG.md`.
- Do not introduce dependencies, services, or application logic without explicit approval.
- Keep edits scoped to declared files; never move or delete existing assets without instruction.
- Security first: prefer least privilege, avoid storing secrets, and refuse risky shortcuts.
- Provide clear, explainable rationale for each change; avoid speculative features.
## Canonical Authority Rule
All project goals, architecture, plans, task scopes, and AI instructions
MUST live inside the `ai/` directory.
No duplicate or parallel control files are allowed elsewhere.
