# dsh-workspace-palette · 工作区快捷面板

一个极简的 DeepSeek Harness 的工作区快捷切换插件，操作方式类似编辑器的命令面板。

Quick workspace switching for DeepSeek Harness, like an editor command palette.

---

## 快捷键

| 动作 | Windows / Linux | macOS |
|---|---|---|
| 打开搜索面板 | `Ctrl+P` 或 `Ctrl+Shift+P` | `Cmd+P` 或 `Cmd+Shift+P` |
| 切换上一个会话 | `Ctrl+↑` | `Cmd+↑` |
| 切换下一个会话 | `Ctrl+↓` | `Cmd+↓` |

> 普通的 `Ctrl+P` / `Cmd+P` 会在浏览器默认动作之前被拦截，因此不会弹出打印对话框。

### 使用方式

1. 按 `Ctrl+P` 在带遮罩的搜索面板中搜索工作区。
2. 输入关键字，按标题或路径过滤；用 `↑` / `↓` 选择。
3. 按 `Enter` 打开该工作区的第一个已有会话。
4. 按 `Esc` 或点击遮罩关闭面板。
5. 在会话中按 `Ctrl+↑` / `Ctrl+↓`，在当前工作区内按侧栏显示顺序循环切换
   上一个 / 下一个会话。

打开或切换后，侧栏会自动滚动定位到对应会话行——必要时先展开折叠的
工作区分组和"展开其余 N 个会话"列表。

## 安装

### 方式一（推荐）：GitHub 地址直装

在 DSH 的插件安装入口直接填入 GitHub 地址，让 DSH 自动拉取安装：

```text
github:menyouneko/dsh-workspace-palette
```

也可以锁定到某个提交版本：

```text
github:menyouneko/dsh-workspace-palette#<commit-sha>
```

### 方式二：克隆仓库后本地安装

```bash
git clone https://github.com/menyouneko/dsh-workspace-palette.git
```

然后在 DSH 的 **Plugins → Add plugin** 中选择克隆下来的
`dsh-workspace-palette/` 目录即可，无需任何配置。

### 方式三：下载 ZIP 安装

下载仓库 ZIP 解压后，在 **Plugins → Add plugin** 中选择解压出的
包目录（包含 `package.json` 的那一层）。

## 许可证

本项目基于 [MIT License](LICENSE) 开源。

## Shortcuts

| Action | Windows / Linux | macOS |
|---|---|---|
| Open the search palette | `Ctrl+P` or `Ctrl+Shift+P` | `Cmd+P` or `Cmd+Shift+P` |
| Previous session | `Ctrl+↑` | `Cmd+↑` |
| Next session | `Ctrl+↓` | `Cmd+↓` |

> The plain `Ctrl+P` / `Cmd+P` gesture is prevented before the browser default
> action, so no print dialog appears.

### Usage

1. Press `Ctrl+P` to open the search palette over a dimmed overlay.
2. Type to filter workspaces by title or path; pick one with `↑` / `↓`.
3. Press `Enter` to open the workspace's first existing session.
4. Press `Esc` or click the mask to close.
5. While a session is open, `Ctrl+↑` / `Ctrl+↓` cycles to the previous / next
   session inside the same workspace, following the sidebar's displayed order.

After opening or switching, the sidebar scrolls to the revealed session row —
expanding a collapsed workspace group and its "Show N more sessions" list when
needed.

## Install

### Option 1 (recommended): install directly from the GitHub URL

Paste the GitHub address into DSH's plugin install entry and let DSH fetch and
install it:

```text
github:menyouneko/dsh-workspace-palette
```

You can also pin a specific commit:

```text
github:menyouneko/dsh-workspace-palette#<commit-sha>
```

### Option 2: clone the repository and install locally

```bash
git clone https://github.com/menyouneko/dsh-workspace-palette.git
```

Then in DSH, open **Plugins → Add plugin** and pick the cloned
`dsh-workspace-palette/` directory. No configuration required.

### Option 3: install from a ZIP download

Download the repository as a ZIP, unpack it, and pick the unpacked
package directory (the layer containing `package.json`) in **Plugins →
Add plugin**.

## License

Released under the [MIT License](LICENSE).
