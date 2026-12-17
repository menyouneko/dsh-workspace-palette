# dsh-workspace-palette · 工作区快捷面板

Quick workspace switching for DeepSeek Harness, like an editor command palette.

DeepSeek Harness 的工作区快捷切换插件，操作方式类似编辑器的命令面板。

---

## 快捷键 · Shortcuts

| 动作 Action | Windows / Linux | macOS |
|---|---|---|
| 打开搜索面板 Open the search palette | `Ctrl+P` 或 `Ctrl+Shift+P` | `Cmd+P` 或 `Cmd+Shift+P` |
| 切换上一个会话 Previous session | `Ctrl+↑` | `Cmd+↑` |
| 切换下一个会话 Next session | `Ctrl+↓` | `Cmd+↓` |

> 普通的 `Ctrl+P` / `Cmd+P` 会在浏览器默认动作之前被拦截，因此不会弹出打印对话框。
>
> The plain `Ctrl+P` / `Cmd+P` gesture is prevented before the browser default action, so no print dialog appears.

## 使用方式 · Usage

### English

1. Press `Ctrl+P` to open the search palette over a dimmed overlay.
2. Type to filter workspaces by title or path; pick one with `↑` / `↓`.
3. Press `Enter` to open the workspace's first existing session.
4. Press `Esc` or click the mask to close.
5. While a session is open, `Ctrl+↑` / `Ctrl+↓` cycles to the previous / next
   session inside the same workspace, following the sidebar's displayed order.

After opening or switching, the sidebar scrolls to the revealed session row —
expanding a collapsed workspace group and its "Show N more sessions" list when
needed.

### 中文

1. 按 `Ctrl+P` 在带遮罩的搜索面板中搜索工作区。
2. 输入关键字，按标题或路径过滤；用 `↑` / `↓` 选择。
3. 按 `Enter` 打开该工作区的第一个已有会话。
4. 按 `Esc` 或点击遮罩关闭面板。
5. 在会话中按 `Ctrl+↑` / `Ctrl+↓`，在当前工作区内按侧栏显示顺序循环切换
   上一个 / 下一个会话。

打开或切换后，侧栏会自动滚动定位到对应会话行——必要时先展开折叠的
工作区分组和"展开其余 N 个会话"列表。

---

## 安装 · Install

Plugins → Add plugin, and point it at this package directory
(`dsh-workspace-palette/`). No configuration required.

在 DSH 的 **Plugins → Add plugin** 中选择本包目录
（`dsh-workspace-palette/`）即可，无需任何配置。
