# Teams UI Mock Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a single-file React mock of MS Teams classic chat, framed in a Mac-style browser window and sliced into labeled `Slot` regions, with controls to unmount the app or the app-rail and a logger that shows Slot mount/unmount events.

**Architecture:** All component code lives in `src/App.tsx`. Styles via a single inline `<style>` block at the top of that file. A module-scope event bus inside `App.tsx` backs `log()` and `useLogger()` — `Slot` writes mount/unmount events directly to the bus in a `useEffect`, and the `Logger` component subscribes via `useSyncExternalStore`. No new dependencies.

**Tech Stack:** React 19, TypeScript, Vite 8 (already scaffolded).

**Testing note:** Per the spec, this is a visual sample — verification is manual via `npm run dev`. No unit tests. Each task ends with a concrete in-browser check. React `StrictMode` is left enabled; expect each mount event to appear twice on first render in dev (`mount` / `unmount` / `mount`). This is the correct StrictMode double-invoke behavior and is actually useful for demoing lifecycle.

---

## File Structure

- **Modify: `src/App.tsx`** — replace scaffold contents. Will contain, in order: `<style>` block, logger bus + `useLogger` hook, `Slot` component, Mac window chrome, Teams layout, Controls, Logger output, `App` root component.
- **Modify: `src/App.css`** — blank the file (styles move into `App.tsx`). Import is removed from `App.tsx` in the same step.
- **Modify: `src/index.css`** — strip scaffold styles down to a minimal body reset so the page background/font is neutral. Still imported by `main.tsx`.
- **Leave alone:** `src/main.tsx`, `index.html`, `vite.config.ts`, everything outside `src/`.
- **Do not delete:** `src/assets/*`, `src/App.css`. Blanking files keeps the diff reviewable; deletion is scope creep.

---

## Task 1: Reset scaffold files

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.css`
- Modify: `src/index.css`

- [ ] **Step 1: Blank `src/App.css`**

Overwrite the file with a single comment (empty file would work too, but a comment makes the intent explicit):

```css
/* styles live in App.tsx */
```

- [ ] **Step 2: Reset `src/index.css` to a minimal reset**

Overwrite the file with:

```css
*, *::before, *::after {
  box-sizing: border-box;
}

html, body, #root {
  margin: 0;
  padding: 0;
  min-height: 100%;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  background: #f3f2f1;
  color: #1f1f1f;
}
```

- [ ] **Step 3: Replace `src/App.tsx` with an empty skeleton**

Overwrite the file with:

```tsx
export default function App() {
  return <div>Teams UI Mock — skeleton</div>;
}
```

This removes the scaffold's `useState` demo, SVG imports, and `App.css` import in one shot.

- [ ] **Step 4: Verify the app still boots**

Run in one terminal: `npm run dev`
Open the URL printed (usually `http://localhost:5173`).
Expected: Page shows the text `Teams UI Mock — skeleton` on a light grey background. No console errors.
Stop the dev server (Ctrl+C) before continuing.

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx src/App.css src/index.css
git commit -m "chore: reset scaffold files for Teams UI mock"
```

---

## Task 2: Logger bus + `useLogger` hook

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Replace `src/App.tsx` with the logger bus and hook**

Overwrite with:

```tsx
import { useSyncExternalStore } from "react";

type LogEntry = { timestamp: string; message: string };

const listeners = new Set<() => void>();
let entries: LogEntry[] = [];

function formatTimestamp(d: Date): string {
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
}

function log(message: string): void {
  entries = [...entries, { timestamp: formatTimestamp(new Date()), message }];
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): LogEntry[] {
  return entries;
}

function useLogger(): LogEntry[] {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export default function App() {
  const logEntries = useLogger();
  return (
    <div style={{ padding: 16 }}>
      <button onClick={() => log("hello")}>Test log</button>
      <pre>{JSON.stringify(logEntries, null, 2)}</pre>
    </div>
  );
}
```

- [ ] **Step 2: Verify bus + hook work**

Run: `npm run dev`
Open the browser. Click "Test log" three times.
Expected: Three entries appear in the `<pre>` block, each with an `HH:MM:SS.mmm` timestamp and message `"hello"`. No console errors.
Stop the dev server.

- [ ] **Step 3: Commit**

```bash
git add src/App.tsx
git commit -m "feat: add logger bus and useLogger hook"
```

---

## Task 3: `Slot` component

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Add `Slot` component and use it in `App`**

Replace the current `App` component (and add `Slot` above it) so the file reads:

```tsx
import { useEffect, useSyncExternalStore, type ReactNode } from "react";

type LogEntry = { timestamp: string; message: string };

const listeners = new Set<() => void>();
let entries: LogEntry[] = [];

function formatTimestamp(d: Date): string {
  const pad = (n: number, w = 2) => String(n).padStart(w, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
}

function log(message: string): void {
  entries = [...entries, { timestamp: formatTimestamp(new Date()), message }];
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): LogEntry[] {
  return entries;
}

function useLogger(): LogEntry[] {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

// ---------- Slot ----------

function Slot({ name, children }: { name: string; children?: ReactNode }) {
  useEffect(() => {
    log(`mount: ${name}`);
    return () => log(`unmount: ${name}`);
  }, [name]);

  return (
    <div className="slot">
      <span className="slot-tag">{name}</span>
      <div className="slot-body">{children}</div>
    </div>
  );
}

// ---------- App ----------

export default function App() {
  const logEntries = useLogger();
  return (
    <div style={{ padding: 16 }}>
      <Slot name="demo">
        <p>Demo content inside a slot.</p>
      </Slot>
      <pre>{JSON.stringify(logEntries, null, 2)}</pre>
    </div>
  );
}
```

Note: `Slot` references `.slot`, `.slot-tag`, `.slot-body` classes that don't exist yet — they're added in Task 4. The slot will render unstyled for this verification.

- [ ] **Step 2: Verify mount/unmount logging**

Run: `npm run dev`
Open the browser.
Expected: The `<pre>` block shows `mount: demo` entries. Because `StrictMode` is active, you should see: `mount: demo`, `unmount: demo`, `mount: demo` (StrictMode double-invokes effects in dev).
Open DevTools console — expect no errors.
Stop the dev server.

- [ ] **Step 3: Commit**

```bash
git add src/App.tsx
git commit -m "feat: add Slot component with mount/unmount logging"
```

---

## Task 4: Styles block

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Add the `<style>` block inside `App`**

At the top of `App`'s returned JSX, insert a single `<style>` element containing all CSS the mock will use. Replace the `App` component body with:

```tsx
export default function App() {
  const logEntries = useLogger();
  return (
    <>
      <style>{STYLES}</style>
      <div className="page">
        <Slot name="demo">
          <p>Demo content inside a slot.</p>
        </Slot>
        <pre>{JSON.stringify(logEntries, null, 2)}</pre>
      </div>
    </>
  );
}
```

Then add this `STYLES` constant just above the `App` component (below `Slot`):

```tsx
const STYLES = `
.page {
  max-width: 1100px;
  margin: 0 auto;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* ---------- Controls ---------- */
.controls {
  display: flex;
  gap: 8px;
  padding: 12px;
  background: #fff;
  border: 1px solid #e1e1e1;
  border-radius: 8px;
}
.controls button {
  font: inherit;
  padding: 6px 12px;
  border: 1px solid #c8c8c8;
  border-radius: 6px;
  background: #f5f5f5;
  cursor: pointer;
}
.controls button:hover { background: #ececec; }

/* ---------- Mac window ---------- */
.mac-window {
  border: 1px solid #d0d0d0;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
  background: #fff;
}
.mac-titlebar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: linear-gradient(#ececec, #dcdcdc);
  border-bottom: 1px solid #cfcfcf;
}
.mac-dots { display: flex; gap: 6px; }
.mac-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1px solid rgba(0, 0, 0, 0.15);
}
.mac-dot.red { background: #ff5f57; }
.mac-dot.yellow { background: #ffbd2e; }
.mac-dot.green { background: #28c940; }
.mac-address {
  flex: 1;
  text-align: center;
  font-size: 12px;
  color: #555;
  background: #fff;
  border: 1px solid #d5d5d5;
  border-radius: 4px;
  padding: 2px 8px;
  max-width: 320px;
  margin: 0 auto;
}

/* ---------- Teams layout ---------- */
.teams-root {
  display: flex;
  height: 520px;
  background: #f5f5f5;
}
.teams-app-rail { width: 56px; flex-shrink: 0; }
.teams-chat-list { width: 280px; flex-shrink: 0; }
.teams-chat-pane { flex: 1; display: flex; flex-direction: column; min-width: 0; }

.rail-icons { display: flex; flex-direction: column; gap: 14px; padding: 12px 0; align-items: center; }
.rail-icon {
  width: 32px; height: 32px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  font-size: 10px;
  display: flex; align-items: center; justify-content: center;
}

.chat-list-heading {
  padding: 12px;
  font-weight: 600;
  border-bottom: 1px solid #e1e1e1;
}
.chat-row {
  display: flex;
  gap: 10px;
  padding: 10px 12px;
  align-items: center;
  border-bottom: 1px solid #efefef;
}
.chat-avatar {
  width: 32px; height: 32px;
  border-radius: 50%;
  background: #cfd8f7;
  flex-shrink: 0;
}
.chat-row-text { min-width: 0; }
.chat-row-name { font-weight: 600; font-size: 13px; }
.chat-row-preview { font-size: 12px; color: #666; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.chat-header-row { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-bottom: 1px solid #e1e1e1; }
.chat-header-title { font-weight: 600; }
.chat-header-actions { margin-left: auto; color: #666; font-size: 12px; }

.messages-list { flex: 1; overflow-y: auto; padding: 16px; display: flex; flex-direction: column; gap: 10px; background: #fafafa; }
.bubble {
  max-width: 60%;
  padding: 8px 12px;
  border-radius: 10px;
  font-size: 13px;
  line-height: 1.35;
}
.bubble.them { background: #fff; border: 1px solid #e6e6e6; align-self: flex-start; }
.bubble.me { background: #e8eaff; align-self: flex-end; }

.composer { display: flex; gap: 8px; padding: 12px 16px; border-top: 1px solid #e1e1e1; background: #fff; }
.composer input {
  flex: 1;
  font: inherit;
  padding: 8px 10px;
  border: 1px solid #d5d5d5;
  border-radius: 6px;
}
.composer button {
  font: inherit;
  padding: 8px 14px;
  border: none;
  border-radius: 6px;
  background: #4b53bc;
  color: #fff;
  cursor: pointer;
}

/* ---------- Slot ---------- */
.slot {
  position: relative;
  border: 1px dashed #b8b8b8;
  border-radius: 6px;
  margin: 6px;
  min-height: 40px;
}
.slot-tag {
  position: absolute;
  top: -9px;
  left: 10px;
  background: #fff;
  padding: 0 6px;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 10px;
  color: #666;
  border: 1px solid #d8d8d8;
  border-radius: 3px;
}
.slot-body { padding: 10px; height: 100%; }

/* App-rail slot gets the Teams purple bleed through its body */
.slot.in-rail { background: #4b53bc; margin: 0; border-radius: 0; border: 1px dashed rgba(255,255,255,0.4); }
.slot.in-rail .slot-tag { background: #4b53bc; color: #fff; border-color: rgba(255,255,255,0.5); }
.slot.in-rail .slot-body { padding: 0; }

.slot.flush { margin: 0; border-radius: 0; }

/* ---------- Logger ---------- */
.logger {
  height: 200px;
  overflow-y: auto;
  background: #1e1e1e;
  color: #e6e6e6;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  white-space: pre;
}
.logger .empty { color: #888; font-style: italic; }
`;
```

- [ ] **Step 2: Verify styling renders**

Run: `npm run dev`
Open the browser.
Expected: The single "demo" slot now has a dashed border and a small `demo` tag in the top-left corner. The page is centered with some padding.
Stop the dev server.

- [ ] **Step 3: Commit**

```bash
git add src/App.tsx
git commit -m "feat: add styles block for Teams UI mock"
```

---

## Task 5: Mac window + Teams layout with slots

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Add `MacWindow` and `TeamsMock` components**

Add both components above `App` (below `STYLES`), and replace `App`'s body to use `TeamsMock`. The relevant additions:

```tsx
function MacWindow({ children }: { children: ReactNode }) {
  return (
    <div className="mac-window">
      <div className="mac-titlebar">
        <div className="mac-dots">
          <span className="mac-dot red" />
          <span className="mac-dot yellow" />
          <span className="mac-dot green" />
        </div>
        <div className="mac-address">teams.microsoft.com</div>
      </div>
      {children}
    </div>
  );
}

function TeamsMock() {
  return (
    <MacWindow>
      <div className="teams-root">
        <div className="teams-app-rail">
          <Slot name="app-rail">
            <div className="rail-icons">
              <div className="rail-icon">Act</div>
              <div className="rail-icon">Chat</div>
              <div className="rail-icon">Tms</div>
              <div className="rail-icon">Cal</div>
              <div className="rail-icon">Call</div>
            </div>
          </Slot>
        </div>
        <div className="teams-chat-list">
          <Slot name="chat-list">
            <div className="chat-list-heading">Chat</div>
            {["Ada Lovelace", "Grace Hopper", "Alan Turing", "Linus Torvalds"].map((n) => (
              <div className="chat-row" key={n}>
                <div className="chat-avatar" />
                <div className="chat-row-text">
                  <div className="chat-row-name">{n}</div>
                  <div className="chat-row-preview">See you at the sync in 5.</div>
                </div>
              </div>
            ))}
          </Slot>
        </div>
        <div className="teams-chat-pane">
          <Slot name="chat-header">
            <div className="chat-header-row">
              <div className="chat-avatar" />
              <div className="chat-header-title">Ada Lovelace</div>
              <div className="chat-header-actions">Call · Video · More</div>
            </div>
          </Slot>
          <Slot name="messages">
            <div className="messages-list">
              <div className="bubble them">Morning! Ready for the sync?</div>
              <div className="bubble me">Yep — joining in 2.</div>
              <div className="bubble them">Bring the roadmap doc.</div>
              <div className="bubble me">On it.</div>
            </div>
          </Slot>
          <Slot name="composer">
            <div className="composer">
              <input placeholder="Type a message" />
              <button type="button">Send</button>
            </div>
          </Slot>
        </div>
      </div>
    </MacWindow>
  );
}
```

- [ ] **Step 2: Apply slot-placement CSS hooks**

The `app-rail` slot should fill its purple column edge-to-edge, and the pane slots should sit flush. `Slot` doesn't accept `className` yet — extend it first, then add the modifier classes at each call site.

Update `Slot` to accept an optional `className`:

```tsx
function Slot({
  name,
  className,
  children,
}: {
  name: string;
  className?: string;
  children?: ReactNode;
}) {
  useEffect(() => {
    log(`mount: ${name}`);
    return () => log(`unmount: ${name}`);
  }, [name]);

  return (
    <div className={`slot${className ? ` ${className}` : ""}`}>
      <span className="slot-tag">{name}</span>
      <div className="slot-body">{children}</div>
    </div>
  );
}
```

Then update the five `Slot` opening tags in `TeamsMock` to add the class modifier (keep their existing children and closing tags unchanged):

- `<Slot name="app-rail">` → `<Slot name="app-rail" className="in-rail">`
- `<Slot name="chat-list">` → `<Slot name="chat-list" className="flush">`
- `<Slot name="chat-header">` → `<Slot name="chat-header" className="flush">`
- `<Slot name="messages">` → `<Slot name="messages" className="flush">`
- `<Slot name="composer">` → `<Slot name="composer" className="flush">`

- [ ] **Step 3: Wire `TeamsMock` into `App`**

Replace `App`'s body with:

```tsx
export default function App() {
  const logEntries = useLogger();
  return (
    <>
      <style>{STYLES}</style>
      <div className="page">
        <TeamsMock />
        <pre>{JSON.stringify(logEntries, null, 2)}</pre>
      </div>
    </>
  );
}
```

- [ ] **Step 4: Verify the mock renders**

Run: `npm run dev`
Open the browser.
Expected:
  - A rounded Mac-style window with three traffic-light dots and `teams.microsoft.com` in the title bar.
  - Three columns: purple app-rail with five rail icons; chat list with four conversation rows; chat pane with a header ("Ada Lovelace"), four message bubbles, and a composer input.
  - Each slot has a dashed outline and a small label tag (`app-rail`, `chat-list`, `chat-header`, `messages`, `composer`).
  - The `<pre>` dump shows five `mount:` entries (or ten with StrictMode unmount/remount pairs).
Stop the dev server.

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx
git commit -m "feat: add Mac window chrome and Teams layout with slots"
```

---

## Task 6: Controls with unmount toggles

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Add `Controls` component**

Add above `App` (below `TeamsMock`):

```tsx
function Controls({
  appMounted,
  setAppMounted,
  appRailMounted,
  setAppRailMounted,
}: {
  appMounted: boolean;
  setAppMounted: (v: boolean) => void;
  appRailMounted: boolean;
  setAppRailMounted: (v: boolean) => void;
}) {
  return (
    <div className="controls">
      <button type="button" onClick={() => setAppMounted(!appMounted)}>
        App: {appMounted ? "mounted" : "unmounted"}
      </button>
      <button
        type="button"
        onClick={() => setAppRailMounted(!appRailMounted)}
        disabled={!appMounted}
      >
        App-rail: {appRailMounted ? "mounted" : "unmounted"}
      </button>
    </div>
  );
}
```

The app-rail button is disabled when the app is unmounted, since toggling it has no visible effect in that state.

- [ ] **Step 2: Add state and conditional rendering in `App`**

Update the import to include `useState`:

```tsx
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
```

Replace `App`'s body with:

```tsx
export default function App() {
  const [appMounted, setAppMounted] = useState(true);
  const [appRailMounted, setAppRailMounted] = useState(true);
  const logEntries = useLogger();
  return (
    <>
      <style>{STYLES}</style>
      <div className="page">
        <Controls
          appMounted={appMounted}
          setAppMounted={setAppMounted}
          appRailMounted={appRailMounted}
          setAppRailMounted={setAppRailMounted}
        />
        {appMounted && <TeamsMock appRailMounted={appRailMounted} />}
        <pre>{JSON.stringify(logEntries, null, 2)}</pre>
      </div>
    </>
  );
}
```

- [ ] **Step 3: Thread `appRailMounted` into `TeamsMock`**

Update `TeamsMock`'s signature and conditionally render the app-rail slot. Replace `TeamsMock` with:

```tsx
function TeamsMock({ appRailMounted }: { appRailMounted: boolean }) {
  return (
    <MacWindow>
      <div className="teams-root">
        {appRailMounted && (
          <div className="teams-app-rail">
            <Slot name="app-rail" className="in-rail">
              <div className="rail-icons">
                <div className="rail-icon">Act</div>
                <div className="rail-icon">Chat</div>
                <div className="rail-icon">Tms</div>
                <div className="rail-icon">Cal</div>
                <div className="rail-icon">Call</div>
              </div>
            </Slot>
          </div>
        )}
        <div className="teams-chat-list">
          <Slot name="chat-list" className="flush">
            <div className="chat-list-heading">Chat</div>
            {["Ada Lovelace", "Grace Hopper", "Alan Turing", "Linus Torvalds"].map((n) => (
              <div className="chat-row" key={n}>
                <div className="chat-avatar" />
                <div className="chat-row-text">
                  <div className="chat-row-name">{n}</div>
                  <div className="chat-row-preview">See you at the sync in 5.</div>
                </div>
              </div>
            ))}
          </Slot>
        </div>
        <div className="teams-chat-pane">
          <Slot name="chat-header" className="flush">
            <div className="chat-header-row">
              <div className="chat-avatar" />
              <div className="chat-header-title">Ada Lovelace</div>
              <div className="chat-header-actions">Call · Video · More</div>
            </div>
          </Slot>
          <Slot name="messages" className="flush">
            <div className="messages-list">
              <div className="bubble them">Morning! Ready for the sync?</div>
              <div className="bubble me">Yep — joining in 2.</div>
              <div className="bubble them">Bring the roadmap doc.</div>
              <div className="bubble me">On it.</div>
            </div>
          </Slot>
          <Slot name="composer" className="flush">
            <div className="composer">
              <input placeholder="Type a message" />
              <button type="button">Send</button>
            </div>
          </Slot>
        </div>
      </div>
    </MacWindow>
  );
}
```

- [ ] **Step 4: Verify toggle behavior**

Run: `npm run dev`
Open the browser.

Check each of these in order:
  1. Initial render shows the full mock; the `<pre>` shows `mount:` entries for all five slots (doubled under StrictMode).
  2. Click `App-rail: mounted` → the purple column disappears. The `<pre>` appends `unmount: app-rail`.
  3. Click `App-rail: unmounted` → the purple column returns. The `<pre>` appends `mount: app-rail`.
  4. Click `App: mounted` → the entire Mac window disappears. The `<pre>` appends `unmount:` for every currently-mounted slot.
  5. The `App-rail` button is now disabled (greyed out).
  6. Click `App: unmounted` → the window returns. The `<pre>` appends `mount:` for every slot.

Stop the dev server.

- [ ] **Step 5: Commit**

```bash
git add src/App.tsx
git commit -m "feat: add controls for unmounting app and app-rail"
```

---

## Task 7: Logger output component

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Replace the `<pre>` dump with a dedicated `Logger` component**

Add above `App`:

```tsx
function Logger() {
  const entries = useLogger();
  if (entries.length === 0) {
    return <div className="logger"><span className="empty">(no events yet)</span></div>;
  }
  return (
    <div className="logger">
      {entries.map((e, i) => (
        <div key={i}>{`[${e.timestamp}] ${e.message}`}</div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Wire `Logger` into `App` and drop `useLogger`/the `<pre>` from `App`**

Replace `App`'s body with:

```tsx
export default function App() {
  const [appMounted, setAppMounted] = useState(true);
  const [appRailMounted, setAppRailMounted] = useState(true);
  return (
    <>
      <style>{STYLES}</style>
      <div className="page">
        <Controls
          appMounted={appMounted}
          setAppMounted={setAppMounted}
          appRailMounted={appRailMounted}
          setAppRailMounted={setAppRailMounted}
        />
        {appMounted && <TeamsMock appRailMounted={appRailMounted} />}
        <Logger />
      </div>
    </>
  );
}
```

- [ ] **Step 3: Verify the logger renders and auto-scrolls readably**

Run: `npm run dev`
Open the browser.
Expected:
  - A dark 200px-tall panel below the mock with timestamped events like `[14:03:22.451] mount: app-rail`.
  - Toggling `App` and `App-rail` buttons appends new lines at the bottom.
  - If the log overflows 200px, the panel scrolls (scroll up manually to confirm older entries are there).

Stop the dev server.

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx
git commit -m "feat: render logger output below the mock"
```

---

## Task 8: Final verification

**Files:** none

- [ ] **Step 1: Run the type checker**

Run: `npx tsc -b`
Expected: exits 0 with no output.

- [ ] **Step 2: Run the lint**

Run: `npm run lint`
Expected: exits 0 with no errors. (Warnings are acceptable.)

- [ ] **Step 3: Run the production build**

Run: `npm run build`
Expected: Vite prints a build summary with no errors, writes to `dist/`.

- [ ] **Step 4: Manual end-to-end check**

Run: `npm run dev`
Open the browser. Confirm all of the following:
  - Controls bar visible at the top with two buttons labeled `App: mounted` and `App-rail: mounted`.
  - Mac-style window with traffic-light dots and `teams.microsoft.com` address bar.
  - Three columns visible inside the window; each of the five slots has a visible dashed frame and name tag.
  - Logger panel at the bottom shows initial `mount:` entries for all five slots.
  - Toggling `App-rail` removes/adds the purple column and emits the matching log entry.
  - Toggling `App` removes/adds the whole window and emits log entries for every slot it contained.
  - Disabled state: when `App: unmounted`, the `App-rail` button is disabled.

Stop the dev server.

- [ ] **Step 5: Tag the completion commit (optional)**

No new commit — Task 7 was the last code change. This task only verifies.
