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
