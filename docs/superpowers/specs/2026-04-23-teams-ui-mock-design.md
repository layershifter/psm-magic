# Teams UI Mock — Design

A single-file React sample that mocks the MS Teams classic chat layout, framed in a Mac-style browser window and sliced into labeled `Slot` regions. The purpose is to demonstrate mount/unmount lifecycle behavior of slotted regions via toggle controls and a live event log.

All code lives in `src/App.tsx`. Styling via a single inline `<style>` block inside `App.tsx`; no CSS files, no new dependencies.

## Page structure

Top-to-bottom inside `App`:

1. **Controls** — horizontal bar with two toggle buttons:
   - `Unmount app` — when off, the entire UI mock (Mac window + its contents) is not rendered.
   - `Unmount app-rail` — when off, the `app-rail` slot is not rendered. Only meaningful when the app is mounted.
2. **UI mock** — Mac-style browser window chrome wrapping the Teams chat layout.
3. **Logger** — fixed-height scrolling `<pre>` listing timestamped lifecycle events, newest last.

## Mac browser window chrome

A rounded container with a grey title strip containing three traffic-light dots (red / yellow / green) on the left and a fake address bar reading `teams.microsoft.com` centered. The chrome is purely decorative and does not use the `Slot` component.

## Teams classic chat layout (inside the Mac window)

Flex row with three columns:

- `app-rail` — narrow left column (~56px) with a vertical stack of placeholder icon tiles (Activity, Chat, Teams, Calendar, Calls). Purple-tinted background to nod to Teams branding.
- `chat-list` — ~280px column showing a "Chat" heading and a list of placeholder conversation rows (avatar circle, name, preview line).
- `chat-pane` — flex-1 column containing three nested slots stacked vertically:
  - `chat-header` — current conversation name + secondary actions strip
  - `messages` — scrollable area with a few placeholder message bubbles
  - `composer` — text-input-shaped box with a send button

Each of the five leaf regions (`app-rail`, `chat-list`, `chat-header`, `messages`, `composer`) is wrapped in a `<Slot name="...">`. `chat-pane` is a plain `<div>` used only for layout; it is not itself a Slot.

## `Slot` component

```tsx
<Slot name="app-rail">…children…</Slot>
```

- Renders a container with a dashed border and a small tag in the top-left showing `name`.
- On mount, calls `log(\`mount: ${name}\`)`.
- On unmount, calls `log(\`unmount: ${name}\`)`.
- Forwards `children` inside the container.

The dashed frame and tag make the structural regions visually explicit against the Teams-like content inside.

## Logger plumbing

A module-scope event bus inside `App.tsx`:

- Private `listeners: Set<(entry: LogEntry) => void>` and private `entries: LogEntry[]`.
- Exported `log(message: string)` — appends an entry `{ timestamp, message }` and notifies all listeners.
- Exported `useLogger()` — React hook using `useSyncExternalStore` to subscribe to the bus and return the current entries array.

`Slot` calls `log` directly in its mount/unmount effect. The `Logger` component calls `useLogger()` and renders entries. This keeps `Slot` independent of any provider — it works anywhere in the tree without wiring.

Timestamps formatted as `HH:MM:SS.mmm` for readable ordering.

## Control behavior

Two pieces of component state in `App`:

- `appMounted: boolean` (default `true`)
- `appRailMounted: boolean` (default `true`)

Rendering rules:

- When `appMounted` is false, the Mac window container is not rendered at all. This unmounts every slot inside it; the logger receives `unmount: <name>` events for each.
- When `appMounted` is true but `appRailMounted` is false, the `app-rail` slot is not rendered and the layout collapses to two columns. The logger receives `unmount: app-rail`.

Toggling the controls back on re-mounts the affected regions and emits `mount: <name>` events in the order React mounts them.

The control buttons show their current state in their label (e.g., `App: mounted` / `App: unmounted`) so the intent is clear.

## Styling

- Single `<style>` tag at the top of `App.tsx` using plain CSS class selectors.
- Neutral page background, centered content column with max width.
- Teams-adjacent palette: purple `#4b53bc` accent for the app-rail, neutral greys for panels, soft dashed border (#bbb) for Slot frames, small monospaced tag for Slot labels.
- Logger uses monospaced font, light-on-dark background, `overflow-y: auto`, fixed height around 200px.

## Out of scope

- Real Teams functionality (no actual messaging, no state beyond the two mount toggles).
- Accessibility polish beyond sensible button elements and semantic landmarks.
- Responsive layout — desktop widths only.
- Tests. This is a visual sample; verification is by running `npm run dev` and toggling the controls.
