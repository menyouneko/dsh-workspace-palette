# dsh-workspace-palette

Quick workspace switching for DeepSeek Harness, like an editor command palette.

- **Ctrl+P** / **Cmd+P** (or **Ctrl+Shift+P**) — open the search palette over a
  dimmed overlay. The plain `Ctrl+P` gesture is prevented before the browser
  default action, so no print dialog appears.
- Type to filter workspaces by title or path; ↑/↓ to pick, **Enter** to open the
  workspace's first existing session; **Esc** or a mask click closes it.
- After opening, the sidebar scrolls to the revealed session row, expanding a
  collapsed workspace group and its "Show N more sessions" list when needed.
- **Ctrl+↑ / Ctrl+↓** (**Cmd+↑ / Cmd+↓** on macOS) — cycle to the previous /
  next session inside the current workspace, following the sidebar's displayed
  order; the sidebar follows along.

## Install

Plugins → Add plugin, and point it at this package directory
(`dsh-workspace-palette/`). No configuration required.
