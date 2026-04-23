# psm-magic

A single-file React sandbox that mocks the MS Teams classic chat UI and uses it to demonstrate a `PhaseStateMachine` per slot with a StrictMode-aware lifecycle.

## `usePSM()` — what it does and how it stays honest under StrictMode

```tsx
const { ref, psm } = usePSM(slotId);
```

Each slot in the UI gets its own `PhaseStateMachine` instance, keyed by the slot's name in a module-scope registry:

```ts
const psmStore = new Map<SlotId, PhaseStateMachine>();
```

The hook has three jobs:

1. **Make sure a PSM exists during render.** On first render for a given `slotId`, it looks up the registry; if nothing is there it constructs a new `PhaseStateMachine(slotId)`, puts it in the registry, and returns it. Creation during render means callers can use `psm` synchronously in the same render cycle (no "it's null on first paint" gotcha).
2. **Hand back a ref for the slot's root DOM node.** Callers spread the ref onto the element that represents the slot (`<div ref={ref}>…</div>`). The hook needs the real DOM node to know when the slot has actually left the document.
3. **Dispose the PSM on a *real* unmount — not a fake one.** This is where it earns its keep.

### The StrictMode problem

In development, React's `<StrictMode>` intentionally mounts each component, runs its effect cleanups, then mounts it again. This surfaces bugs where cleanup and setup don't cancel out. But if you naively dispose the PSM in `useEffect`'s cleanup, you'll destroy a perfectly live state machine the moment the user loads the page, then re-create it on the fake remount — losing any state that was registered in between.

So the cleanup needs to distinguish:

- *Fake* unmount: React is simulating, the DOM node stays in the document.
- *Real* unmount: the component is gone for good; React has removed the DOM node.

### The detection: `node.isConnected`

```tsx
useEffect(() => {
  const node = ref.current;
  return () => {
    if (node && !node.isConnected) {
      psmStore.get(id)?.dispose();
      psmStore.delete(id);
    }
  };
}, [id]);
```

`Node.isConnected` returns `true` while the node is reachable from `document`, and flips to `false` the instant any ancestor is detached from the document tree. React removes unmounted subtrees before running `useEffect` cleanups, so by the time the cleanup fires:

- On a StrictMode fake unmount, the slot is still in the document → `isConnected === true` → skip.
- On a real unmount, the slot (or its wrapper) has been removed → `isConnected === false` → dispose.

### Why not `parentElement`?

The first version of this hook checked `!node.parentElement`. That was wrong. When a slot lives inside a conditionally-rendered wrapper (e.g. `{appRailMounted && <div class="teams-app-rail"><Slot /></div>}`), removing the wrapper detaches the whole subtree in one step — but the slot's direct parent element is still the wrapper, which is just orphaned. `parentElement` stays non-null, and the cleanup silently does nothing. `isConnected` walks up to the document, so it catches ancestor detachment that `parentElement` can't.

### Lifecycle in one picture

Given the log events you can see in the on-page "LOG" panel:

| Event sequence | What happened |
|---|---|
| `psm:create app-rail` → `mount: app-rail` | First real mount. |
| `mount: app-rail` → `unmount: app-rail` → `mount: app-rail` | StrictMode simulating; no PSM event — `isConnected` is still true. |
| `unmount: app-rail` → `psm:dispose app-rail` | Real unmount (user toggled off). |
| `psm:create app-rail` → `mount: app-rail` | Real remount (user toggled back on). |

`psm:create` appears exactly once per real mount; `psm:dispose` exactly once per real unmount. That's the contract.

## Running it

```bash
npm install
npm run dev     # start Vite dev server
npm run build   # type-check + production build
npm run lint    # ESLint
```

Open the dev server URL, then use the **App** and **App-rail** toggle buttons in the controls bar to unmount parts of the tree and watch the events stream into the logger.

## Project layout

The whole application lives in `src/App.tsx`:

- Logger bus (`log()`, `clearLog()`, `useLogger()`) — a tiny external store backed by `useSyncExternalStore`.
- `PhaseStateMachine` class, `psmStore` registry, `usePSM()` hook.
- `Slot` — labeled dashed-border wrapper that calls `usePSM(name)` and logs React-level mount/unmount.
- `MacWindow` + `TeamsMock` — decorative chrome and the Teams-style layout.
- `Controls` — the unmount toggle buttons.
- `Logger` — the dark console panel (newest events on top, with a Clear button).
- `App` — wires the three sections together.

Design and implementation notes live under `docs/superpowers/`.
