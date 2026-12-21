# Empty worktree environment overrides

The existing worktree policy and review runner contract use shell-style fallback:
`${VOID_WORKTREES:-${XDG_DATA_HOME:-$HOME/.local/share}/git-worktrees}`.
The CLI review boundary used nullish coalescing, which keeps empty strings.
An empty worktree override therefore reached the review runner as an empty root.
An empty data home with an unset worktree override reached it as the relative `git-worktrees` root.

The boundary now treats unset and empty values alike. Nonempty values retain their precedence and exact value.
This includes a whitespace-only override: it is nonempty, and this fix does not add path validation.
No new policy, public option, helper or dependency is introduced.

Seven table cases call the actual asynchronous CLI boundary with an isolated current directory.
They replace the downstream review command with a spy and inspect its received root.
Three empty-value cases failed before the production change; unset and nonempty cases already passed.
The fixture restores both environment variables and spies after each case.
These tests prove boundary selection, not Git worktree creation, native review or consumer activation.
The existing review path builder and review command remain unchanged.
