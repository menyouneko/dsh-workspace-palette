window.__ModuleLoader__.load({
  id: 'dsh-workspace-palette',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    return {
      inject: ['slots', 'workspaces', 'uiWorkspace', 'sessions', 'shortcuts', 'locale'],
      apply(ctx) {
        const t = ctx.locale.bind('wspalette');

        // Locale dictionary for the palette texts.
        ctx.effect(() => ctx.locale.register('wspalette', {
          'en': {
            placeholder: 'Search workspaces...',
            empty: 'No matching workspace',
            openHint: 'Enter to open · Esc to close',
            switchPrev: 'Previous session in workspace',
            switchNext: 'Next session in workspace',
          },
          'zh-CN': {
            placeholder: '搜索工作区...',
            empty: '没有匹配的工作区',
            openHint: '回车打开 · Esc 关闭',
            switchPrev: '切换到工作区内上一个会话',
            switchNext: '切换到工作区内下一个会话',
          },
        }), 'workspace-palette: locale');

        // ---- CSS ----------------------------------------------------------------
        // The web-shell module loader provides no `styles` builtin; inject a plain
        // <style> tag and return its remover as the effect cleanup.
        ctx.effect(() => {
          const tag = document.createElement('style');
          tag.dataset.plugin = 'workspace-palette';
          tag.textContent = `
          .wspalette-mask {
            position: fixed; inset: 0; z-index: 3000;
            background: rgba(0, 0, 0, 0.4);
            backdrop-filter: blur(2px);
            display: flex; align-items: flex-start; justify-content: center;
            padding-top: 14vh;
          }
          .wspalette-box {
            width: min(560px, calc(100vw - 48px));
            background: var(--dsw-alias-bg-overlay);
            border: 1px solid var(--dsw-alias-border-l1);
            border-radius: 16px;
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.08),
              0 12px 40px rgba(0, 0, 0, 0.24),
              0 32px 80px rgba(0, 0, 0, 0.18);
            overflow: hidden;
            display: flex; flex-direction: column;
          }
          .wspalette-input {
            margin: 14px 14px 10px;
            padding: 11px 14px;
            border: 1px solid var(--dsw-alias-border-l1);
            border-radius: 12px;
            background: var(--dsw-alias-bg-layer-1);
            color: var(--dsw-alias-label-primary);
            font-size: 14px;
            line-height: 1.4;
            outline: none;
            box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.06);
            transition: border-color 180ms cubic-bezier(0.2, 0, 0, 1),
              box-shadow 180ms cubic-bezier(0.2, 0, 0, 1),
              background-color 180ms cubic-bezier(0.2, 0, 0, 1);
          }
          .wspalette-input::placeholder {
            color: var(--dsw-alias-label-secondary);
            opacity: 0.7;
            transition: opacity 150ms ease;
          }
          .wspalette-input:hover:not(:focus) {
            border-color: var(--dsw-alias-border-l2);
            background: var(--dsw-alias-bg-layer-2);
          }
          .wspalette-input:focus {
            border-color: var(--dsw-alias-brand-primary);
            background: var(--dsw-alias-bg-base);
            box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.04),
              0 0 0 3px color-mix(in srgb, var(--dsw-alias-brand-primary) 22%, transparent);
          }
          .wspalette-input:focus::placeholder { opacity: 0.4; }
          .wspalette-list { max-height: 320px; overflow-y: auto; padding: 0 8px 8px; }
          .wspalette-row {
            display: flex; flex-direction: column; gap: 2px;
            padding: 8px 10px; border-radius: 8px; cursor: pointer;
            border-left: 3px solid transparent;
          }
          .wspalette-row-title {
            color: var(--dsw-alias-label-primary);
            font-size: 14px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          }
          .wspalette-row-path {
            color: var(--dsw-alias-label-secondary);
            font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          }
          .wspalette-row-active {
            background: var(--dsw-alias-bg-layer-2);
            border-left-color: var(--dsw-alias-brand-primary);
          }
          .wspalette-empty { padding: 16px 12px; color: var(--dsw-alias-label-secondary); font-size: 13px; }
          .wspalette-hint {
            padding: 8px 12px; border-top: 1px solid var(--dsw-alias-border-l1);
            color: var(--dsw-alias-label-secondary); font-size: 12px;
          }
          `;
          document.head.append(tag);
          return () => { tag.remove(); };
        }, 'workspace-palette: styles');

        // ---- data helpers -------------------------------------------------------
        const workspacesSnapshot = () => ctx.workspaces.list.getSnapshot();

        const currentSession = () => Object.values(ctx.sessions.list.getSnapshot().byId)
          .find(row => (row.retainedBy?.mainView ?? 0) > 0);

        const matchWorkspaces = (query) => {
          const snap = workspacesSnapshot();
          const q = query.trim().toLowerCase();
          const rows = snap.items.map(ws => ({
            workspace: ws,
            title: ws.title?.trim() || ws.path,
            path: ws.path,
          }));
          if (q === '') return rows;
          return rows.filter(row =>
            row.title.toLowerCase().includes(q) || row.path.toLowerCase().includes(q));
        };

        // Reveal a session row in the sidebar: wait for the browser to mount the
        // row after navigation, expand its workspace group if collapsed, then
        // scroll it to about one third from the top of its list viewport (the
        // comfortable "current item" band), without touching page-level scroll.
        // Bounded retries; silently gives up when the sidebar is hidden.
        function revealInSidebar(workspaceId, sessionId) {
          const deadline = Date.now() + 3000;
          const scrollToBand = (row) => {
            let scroller = row.parentElement;
            while (scroller !== null && scroller !== document.body) {
              const style = window.getComputedStyle(scroller);
              if (/(auto|scroll)/.test(style.overflowY)) break;
              scroller = scroller.parentElement;
            }
            if (scroller === null || scroller === document.body) {
              row.scrollIntoView({ block: 'center' });
              return;
            }
            const rect = scroller.getBoundingClientRect();
            const offset = row.getBoundingClientRect().top - rect.top;
            scroller.scrollTop += offset - rect.height * 0.3;
          };
          const tick = () => {
            let row = document.querySelector(`[data-row-key="session:${sessionId}"]`);
            if (row === null) {
              const group = document.querySelector(`[data-row-key="workspace:${workspaceId}"]`);
              if (group !== null && group.getAttribute('aria-expanded') === 'false') {
                group.click();
              }
              // Long groups render only a head; keep raising the watermark until
              // the target row mounts (each click renders 5 more, or all).
              const overflow = document.querySelector(`[data-row-key="overflow:${workspaceId}"]`);
              if (overflow !== null && overflow.getAttribute('aria-expanded') === 'false') {
                overflow.click();
              }
              row = document.querySelector(`[data-row-key="session:${sessionId}"]`);
            }
            if (row !== null) {
              scrollToBand(row);
              // The browser's row-mount and expand animations shift layout after
              // the first scroll; re-check twice so the row stays in the band.
              window.setTimeout(() => {
                if (row.isConnected) scrollToBand(row);
              }, 200);
              window.setTimeout(() => {
                if (row.isConnected) scrollToBand(row);
              }, 500);
              return;
            }
            if (Date.now() < deadline) window.setTimeout(tick, 120);
          };
          tick();
        }

        const openWorkspaceFirstSession = (ws) => {
          const snap = workspacesSnapshot();
          const first = ws.sessionIds.find(id => !snap.archivedSessionIds.includes(id));
          if (first !== undefined) {
            // Open the existing session directly: openWorkspace() would create a
            // blank placeholder session ("新会话") for workspaces without a
            // last-open session, polluting the top of the group.
            ctx.uiWorkspace.openSession(first);
            revealInSidebar(ws.workspaceId, first);
          } else {
            void ctx.uiWorkspace.openWorkspace(ws.workspaceId);
          }
        };

        function switchSession(delta) {
          const current = currentSession();
          if (current === undefined) return { status: 'blocked', reason: 'no open session' };
          const snap = workspacesSnapshot();
          const ws = snap.items.find(item => item.sessionIds.includes(current.id));
          if (ws === undefined) return { status: 'blocked', reason: 'current session has no workspace' };
          // Mirror the browser's display order: pinned rows first, then the
          // Workspace inventory order; blank placeholders and archived rows
          // never participate.
          const byId = ctx.sessions.list.getSnapshot().byId;
          const pinned = new Set(snap.pinnedSessionIds);
          const archived = new Set(snap.archivedSessionIds);
          const ordered = [];
          for (const wantPinned of [true, false]) {
            for (const id of ws.sessionIds) {
              const summary = byId[id];
              if (summary === undefined || summary.blank) continue;
              if (archived.has(id)) continue;
              if (pinned.has(id) !== wantPinned) continue;
              ordered.push(id);
            }
          }
          const index = ordered.indexOf(current.id);
          if (index < 0 || ordered.length < 2) return { status: 'blocked', reason: 'no sibling session' };
          const next = ordered[(index + delta + ordered.length) % ordered.length];
          ctx.uiWorkspace.openSession(next);
          revealInSidebar(ws.workspaceId, next);
          return { status: 'handled', run: () => {} };
        };

        // ---- overlay state bridge ----------------------------------------------
        let setOpenExternal = null;
        function openPalette() { if (setOpenExternal !== null) setOpenExternal(true); }
        function closePalette() { if (setOpenExternal !== null) setOpenExternal(false); }

        // ---- palette component --------------------------------------------------
        function Palette() {
          const [open, setOpen] = React.useState(false);
          const [query, setQuery] = React.useState('');
          const [active, setActive] = React.useState(0);
          const inputRef = React.useRef(null);
          const rowRefs = React.useRef([]);

          React.useEffect(() => {
            setOpenExternal = setOpen;
            return () => { setOpenExternal = null; };
          }, []);

          const rows = open ? matchWorkspaces(query) : [];
          const clamped = Math.min(active, Math.max(rows.length - 1, 0));

          React.useEffect(() => { setActive(0); }, [query]);
          React.useEffect(() => {
            if (open) {
              setQuery('');
              setActive(0);
              const timer = window.setTimeout(() => { inputRef.current?.focus(); }, 0);
              return () => { window.clearTimeout(timer); };
            }
            return undefined;
          }, [open]);

          if (!open) return null;

          const choose = (row) => {
            setOpen(false);
            openWorkspaceFirstSession(row.workspace);
          };
          const onKeyDown = (event) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault();
              const next = Math.min(clamped + 1, rows.length - 1);
              setActive(next);
              rowRefs.current[next]?.scrollIntoView({ block: 'nearest' });
            } else if (event.key === 'ArrowUp') {
              event.preventDefault();
              const prev = Math.max(clamped - 1, 0);
              setActive(prev);
              rowRefs.current[prev]?.scrollIntoView({ block: 'nearest' });
            } else if (event.key === 'Enter') {
              event.preventDefault();
              if (rows[clamped] !== undefined) choose(rows[clamped]);
            } else if (event.key === 'Escape') {
              event.preventDefault();
              setOpen(false);
            }
          };

          return h('div', { className: 'wspalette-mask', onMouseDown: () => setOpen(false) },
            h('div', {
              className: 'wspalette-box',
              onMouseDown: (event) => { event.stopPropagation(); },
              onKeyDown,
            },
              h('input', {
                ref: inputRef,
                className: 'wspalette-input',
                placeholder: t('placeholder'),
                value: query,
                onChange: (event) => setQuery(event.target.value),
                spellCheck: false,
              }),
              h('div', { className: 'wspalette-list' },
                rows.length === 0
                  ? h('div', { className: 'wspalette-empty' }, t('empty'))
                  : rows.map((row, index) => h('div', {
                      key: row.workspace.workspaceId,
                      ref: (node) => { rowRefs.current[index] = node; },
                      className: index === clamped ? 'wspalette-row wspalette-row-active' : 'wspalette-row',
                      onMouseEnter: () => setActive(index),
                      onClick: () => choose(row),
                    },
                      h('div', { className: 'wspalette-row-title' }, row.title),
                      h('div', { className: 'wspalette-row-path' }, row.path))),
              ),
              h('div', { className: 'wspalette-hint' }, t('openHint')),
            ),
          );
        }

        // Mount the palette into the frame-wide floating layer.
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'workspace-palette', order: 1000,
        }, Palette));

        // Visible sidebar-foot button: backup entry point and load evidence.
        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action', id: 'workspace-palette', order: 100,
        }, function PaletteButton() {
          return h('button', {
            type: 'button',
            title: t('placeholder'),
            'aria-label': t('placeholder'),
            onClick: () => openPalette(),
            style: {
              background: 'none', border: 'none', cursor: 'pointer', padding: '4px',
              color: 'var(--dsw-alias-label-secondary)', display: 'flex', alignItems: 'center',
            },
          }, h('svg', { viewBox: '0 0 24 24', width: 18, height: 18, 'aria-hidden': true },
            h('path', { d: 'M15.5 14h-.79l-.28-.27a6.5 6.5 0 1 0-.7.7l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0A4.5 4.5 0 1 1 14 9.5 4.5 4.5 0 0 1 9.5 14z', fill: 'currentColor' })));
        }));

        console.log('dsh-workspace-palette: client module applied');

        // ---- shortcuts ----------------------------------------------------------
        // Mac compatibility: the shortcut service maps `primary` to Cmd on macOS
        // and Ctrl elsewhere. The palette opens on Ctrl/Cmd+Shift+P, declared for
        // every desktop and web profile; a capture-phase interceptor additionally
        // provides the plain-key gesture with preventDefault, which stops the
        // browser's native print and scroll gestures.
        const isMacDevice = () => /darwin|mac|iphone|ipad/iu.test(navigator.platform);
        const primaryPressed = (event) => isMacDevice() ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;

        const registerPaletteShortcut = (id, label, aliases, code, webModifiers, resolve) => {
          ctx.effect(() => {
            try {
              return ctx.shortcuts.register({
            id,
            label,
            aliases,
            defaults: {
              'desktop:macos': { code, modifiers: ['primary'] },
              'desktop:windows': { code, modifiers: ['primary'] },
              'desktop:linux': { code, modifiers: ['primary'] },
              'web:macos': { code, modifiers: webModifiers },
              'web:windows': { code, modifiers: webModifiers },
            },
            regions: ['page', 'editable'],
            modals: [],
            resolve,
            });
            } catch (error) {
              // One unsupported profile must not kill the rest of the plugin.
              console.error('workspace-palette: shortcut registration failed', id, error);
              return () => {};
            }
          }, `workspace-palette: ${id}`);
        };

        // Ctrl/Cmd+Shift+P opens the palette. The resolve always answers "handled",
        // and the shortcut layer calls preventDefault on handled gestures, so the
        // native print dialog is suppressed on desktop.
        registerPaletteShortcut('workspacePalette.open', () => t('placeholder'),
          ['workspace palette', 'search workspaces'], 'KeyP', ['primary', 'shift'],
          () => ({ status: 'handled', run: openPalette }));

        // Ctrl/Cmd+Up / Ctrl/Cmd+Down switch sessions inside the current workspace.
        // Arrow keys are globally reserved in the shortcut registry (any modifier
        // combination is rejected), so these gestures are handled by the
        // capture-phase interceptor below instead of a registered command.

        // Capture-phase interceptor on every runtime: plain Ctrl/Cmd+P and
        // Ctrl/Cmd+Up/Down. preventDefault() before the browser default action
        // suppresses printing; stopImmediatePropagation keeps the app's own
        // bubble-phase dispatch from handling the same gesture twice.
        ctx.effect(() => {
          const onKey = (event) => {
            if (event.repeat || event.altKey || !primaryPressed(event)) return;
            if (event.code === 'KeyP') {
              // Plain Ctrl/Cmd+P and Ctrl/Cmd+Shift+P both open the palette;
              // preventDefault before the default action stops the print dialog.
              event.preventDefault();
              event.stopImmediatePropagation();
              openPalette();
            } else if ((event.code === 'ArrowUp' || event.code === 'ArrowDown') && !event.shiftKey) {
              event.preventDefault();
              event.stopImmediatePropagation();
              switchSession(event.code === 'ArrowUp' ? -1 : 1);
            }
          };
          window.addEventListener('keydown', onKey, true);
          return () => { window.removeEventListener('keydown', onKey, true); };
        }, 'workspace-palette: web-interceptor');
      },
    };
  },
});
