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
          // DSH's Chinese locale id is 'zh'; register it under both spellings
          // so either environment resolves the Chinese dictionary.
          'zh': {
            placeholder: '搜索工作区...',
            empty: '没有匹配的工作区',
            openHint: 'Enter 打开 · Esc 关闭',
            switchPrev: '切换到工作区内上一个会话',
            switchNext: '切换到工作区内下一个会话',
          },
          'zh-CN': {
            placeholder: '搜索工作区...',
            empty: '没有匹配的工作区',
            openHint: 'Enter 打开 · Esc 关闭',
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
            background: var(--dsw-alias-bg-mask-1, rgba(0, 0, 0, 0.35));
            display: flex; align-items: flex-start; justify-content: center;
            padding-top: 14vh;
          }
          .wspalette-box {
            width: min(560px, calc(100vw - 48px));
            background: var(--dsw-alias-bg-layer-2);
            border: none;
            border-radius: var(--dsw-radius-lg);
            box-shadow: var(--dsw-elevation-prominent);
            overflow: hidden;
            display: flex; flex-direction: column;
          }
          .wspalette-input {
            margin: 10px 10px 8px;
            padding: 8px 12px 8px 14px;
            border: 0.5px solid var(--dsw-alias-border-l2);
            border-radius: var(--dsw-radius-md);
            background: transparent;
            color: var(--dsw-alias-label-primary);
            font-size: 14px;
            font-weight: 400;
            line-height: 22px;
            outline: none;
            transition: border-color 180ms var(--ds-ease-in-out, ease-in-out),
              background-color 180ms var(--ds-ease-in-out, ease-in-out);
          }
          .wspalette-input::placeholder {
            color: var(--dsw-alias-label-tertiary);
          }
          .wspalette-input:hover:not(:focus) {
            background: var(--dsw-alias-interactive-bg-hover);
          }
          .wspalette-input:focus {
            border-color: var(--dsw-alias-border-l3);
            background: var(--dsw-alias-interactive-bg-hover);
          }          .wspalette-input:focus::placeholder { opacity: 0.6; }
          /* Rows are 50px tall (7+18+2+16); 6 rows = 300px so the scroll edge
             never cuts through a row's text. */
          .wspalette-list { max-height: 300px; overflow-y: auto; padding: 2px 10px 16px; }
          .wspalette-row {
            display: flex; flex-direction: column; gap: 2px;
            padding: 7px 10px; border-radius: var(--dsw-radius-sm); cursor: pointer;
          }
          .wspalette-row-title {
            color: var(--dsw-alias-label-primary);
            font-size: 13px; line-height: 18px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          }
          .wspalette-row-path {
            color: var(--dsw-alias-label-tertiary);
            font-size: 12px; line-height: 16px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
          }
          .wspalette-row-active {
            /* Brand blue from the plugin icon (rgb(36,123,191)) at readable alpha. */
            background: rgba(36, 123, 191, 0.35);
          }
          .wspalette-empty { padding: 16px 12px; color: var(--dsw-alias-label-tertiary); font-size: 13px; }
          .wspalette-hint {
            margin: 0px 10px 8px;
            padding: 8px 4px 0; border-top: 0.5px solid var(--dsw-alias-border-l2);
            color: var(--dsw-alias-label-tertiary); font-size: 12px;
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
        // A generation token cancels every pending timer of a superseded reveal,
        // so rapid Ctrl+Up/Down switching never lets stale scrolls fight the
        // newest one.
        let revealGeneration = 0;
        function revealInSidebar(workspaceId, sessionId) {
          const generation = ++revealGeneration;
          const deadline = Date.now() + 3000;
          const timers = [];
          const later = (fn, ms) => {
            timers.push(window.setTimeout(() => {
              if (generation !== revealGeneration) return;
              fn();
            }, ms));
          };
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
              later(() => { if (row.isConnected) scrollToBand(row); }, 200);
              later(() => { if (row.isConnected) scrollToBand(row); }, 500);
              return;
            }
            if (Date.now() < deadline) later(tick, 120);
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
          // Mirror the browser's display order. The sidebar's own sort
          // preference ("Last updated" vs "Manual") lives in its private view
          // store, so the rendered row order in the DOM is the source of truth:
          // adopt it for every row currently mounted (the visible head), and
          // keep the computed "updated desc, pinned first" order for the rest.
          const byId = ctx.sessions.list.getSnapshot().byId;
          const pinned = new Set(snap.pinnedSessionIds);
          const archived = new Set(snap.archivedSessionIds);
          const visible = ws.sessionIds.filter((id) => {
            const summary = byId[id];
            return summary !== undefined && !summary.blank && !archived.has(id);
          });
          const base = [...visible].sort((a, b) => {
            const left = byId[a].updatedAt;
            const right = byId[b].updatedAt;
            if (left !== right) return right - left;
            return a < b ? -1 : 1;
          });
          const computed = [...base.filter(id => pinned.has(id)), ...base.filter(id => !pinned.has(id))];
          const inWorkspace = new Set(ws.sessionIds);
          const domOrder = [...document.querySelectorAll('[data-row-key^="session:"]')]
            .map(el => (el.getAttribute('data-row-key') ?? '').slice('session:'.length))
            .filter(id => inWorkspace.has(id) && computed.includes(id));
          let ordered = computed;
          if (domOrder.length >= 2 && domOrder.includes(current.id)) {
            const mounted = new Set(domOrder);
            ordered = [...domOrder, ...computed.filter(id => !mounted.has(id))];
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
          // Close on Escape wherever the focus is (capture phase, panel lifetime).
          React.useEffect(() => {
            if (!open) return undefined;
            const onEsc = (event) => {
              if (event.key !== 'Escape') return;
              event.preventDefault();
              event.stopImmediatePropagation();
              setOpen(false);
            };
            window.addEventListener('keydown', onEsc, true);
            return () => { window.removeEventListener('keydown', onEsc, true); };
          }, [open]);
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
