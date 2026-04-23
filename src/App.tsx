import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";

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

function clearLog(): void {
  entries = [];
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

// ---------- PhaseStateMachine ----------

type SlotId = string;
type PhaseCallback = () => void;

class PhaseStateMachine {
  readonly id: SlotId;
  private callbacks = new Map<string, Set<PhaseCallback>>();

  constructor(id: SlotId) {
    this.id = id;
    log(`psm:create ${id}`);
  }

  registerForPhase(phase: string, cb: PhaseCallback): () => void {
    let set = this.callbacks.get(phase);
    if (!set) {
      set = new Set();
      this.callbacks.set(phase, set);
    }
    set.add(cb);
    log(`psm:register ${this.id}/${phase}`);
    return () => {
      set!.delete(cb);
    };
  }

  dispose(): void {
    this.callbacks.clear();
    log(`psm:dispose ${this.id}`);
  }
}

const psmStore = new Map<SlotId, PhaseStateMachine>();

function usePSM(id: SlotId): {
  ref: RefObject<HTMLDivElement | null>;
  psm: PhaseStateMachine;
} {
  const ref = useRef<HTMLDivElement>(null);

  // Use psmStore as the cache. Creation happens during render (first lookup
  // for a given id) and survives StrictMode's double render because the
  // second invocation finds the existing instance.
  let psm = psmStore.get(id);
  if (!psm) {
    psm = new PhaseStateMachine(id);
    psmStore.set(id, psm);
  }

  useEffect(() => {
    const node = ref.current;
    return () => {
      // In React 18+ StrictMode the DOM node remains in the document during
      // the fake unmount, so isConnected is true. On a real unmount, React
      // removes the subtree before useEffect cleanup runs, so isConnected
      // is false — even when the slot's direct parent element is itself a
      // conditionally rendered wrapper that got detached along with it.
      if (node && !node.isConnected) {
        psmStore.get(id)?.dispose();
        psmStore.delete(id);
      }
    };
  }, [id]);

  return { ref, psm };
}

// ---------- Slot ----------

function Slot({
  name,
  className,
  children,
}: {
  name: string;
  className?: string;
  children?: ReactNode;
}) {
  const { ref } = usePSM(name);
  useEffect(() => {
    log(`mount: ${name}`);
    return () => log(`unmount: ${name}`);
  }, [name]);

  return (
    <div ref={ref} className={`slot${className ? ` ${className}` : ""}`}>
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
.teams-chat-list { width: 280px; flex-shrink: 0; border-right: 1px solid #e1e1e1; background: #fff; overflow-y: auto; }
.teams-chat-pane { flex: 1; display: flex; flex-direction: column; min-width: 0; background: #fff; }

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
.slot.in-rail { background: #4b53bc; margin: 0; border-radius: 0; border: 1px dashed rgba(255,255,255,0.4); height: 100%; }
.slot.in-rail .slot-tag { background: #4b53bc; color: #fff; border-color: rgba(255,255,255,0.5); }
.slot.in-rail .slot-body { padding: 0; }

.slot.flush { margin: 0; border-radius: 0; }
.slot.flush .slot-body { padding: 0; }

/* Grow modifier: slot fills remaining flex space and lets its child scroll */
.slot.grow { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.slot.grow .slot-body { flex: 1; min-height: 0; display: flex; flex-direction: column; height: auto; }

/* ---------- Logger ---------- */
.logger {
  height: 200px;
  background: #1e1e1e;
  color: #e6e6e6;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 12px;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.logger-header {
  display: flex;
  align-items: center;
  padding: 6px 10px;
  background: #2b2b2b;
  border-bottom: 1px solid #3a3a3a;
}
.logger-title {
  color: #aaa;
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.logger-clear {
  margin-left: auto;
  font: inherit;
  font-size: 11px;
  color: #e6e6e6;
  background: transparent;
  border: 1px solid #555;
  border-radius: 4px;
  padding: 2px 8px;
  cursor: pointer;
}
.logger-clear:hover { background: #3a3a3a; }
.logger-body {
  flex: 1;
  overflow-y: auto;
  padding: 10px 12px;
  white-space: pre;
}
.logger .empty { color: #888; font-style: italic; }
`;

// ---------- Mac window + Teams layout ----------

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
          <Slot name="messages" className="flush grow">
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

// ---------- Logger output ----------

function Logger() {
  const logEntries = useLogger();
  return (
    <div className="logger">
      <div className="logger-header">
        <span className="logger-title">log</span>
        <button type="button" className="logger-clear" onClick={clearLog}>
          Clear
        </button>
      </div>
      <div className="logger-body">
        {logEntries.length === 0 ? (
          <span className="empty">(no events yet)</span>
        ) : (
          logEntries
            .slice()
            .reverse()
            .map((e, i) => {
              const originalIndex = logEntries.length - 1 - i;
              return (
                <div key={originalIndex}>{`[${e.timestamp}] ${e.message}`}</div>
              );
            })
        )}
      </div>
    </div>
  );
}

// ---------- Controls ----------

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

// ---------- App ----------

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
