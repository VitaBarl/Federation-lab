const HISTORY_KEY = "trident-federation:events:v5";
const CHANNEL_NAME = "trident-federation:v5";
const localTarget = new EventTarget();
const channel = "BroadcastChannel" in window ? new BroadcastChannel(CHANNEL_NAME) : null;
const seenIds = new Set();

function loadHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]"); }
  catch { return []; }
}

function saveHistory(events) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(events.slice(-160)));
}

function deliver(event) {
  if (!event?.id || seenIds.has(event.id)) return;
  seenIds.add(event.id);
  if (seenIds.size > 500) seenIds.delete(seenIds.values().next().value);
  localTarget.dispatchEvent(new CustomEvent("federation-event", { detail: event }));
}

if (channel) channel.addEventListener("message", (message) => deliver(message.data));
window.addEventListener("storage", (event) => {
  if (event.key !== HISTORY_KEY || !event.newValue) return;
  const latest = JSON.parse(event.newValue).at(-1);
  if (latest) deliver(latest);
});

export const bus = {
  publish(source, type, payload = {}) {
    const history = loadHistory();
    const signature = `${source}|${type}|${JSON.stringify(payload)}`;
    const recentDuplicate = [...history].reverse().find((item) =>
      `${item.source}|${item.type}|${JSON.stringify(item.payload)}` === signature &&
      Date.now() - new Date(item.timestamp).getTime() < 1200
    );
    if (recentDuplicate) return recentDuplicate;
    const event = {
      id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`,
      source,
      type,
      payload,
      timestamp: new Date().toISOString()
    };
    history.push(event);
    saveHistory(history);
    deliver(event);
    channel?.postMessage(event);
    return event;
  },
  subscribe(handler) {
    const listener = (event) => handler(event.detail);
    localTarget.addEventListener("federation-event", listener);
    return () => localTarget.removeEventListener("federation-event", listener);
  },
  history() { return loadHistory(); },
  reset(source = "HUB") {
    localStorage.removeItem(HISTORY_KEY);
    return this.publish(source, "system.reset", { reason: "operator-reset" });
  }
};

export function eventTime(event) {
  return new Intl.DateTimeFormat("it-IT", { hour:"2-digit", minute:"2-digit", second:"2-digit" }).format(new Date(event.timestamp));
}
