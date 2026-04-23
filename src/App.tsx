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

// ---------- Styles ----------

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

// ---------- App ----------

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
