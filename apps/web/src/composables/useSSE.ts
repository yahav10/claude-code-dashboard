import { ref, onUnmounted } from 'vue';

export type ConnectionState = 'connecting' | 'connected' | 'disconnected';

export function useSSE(url: string) {
  const state = ref<ConnectionState>('disconnected');
  const lastEvent = ref<{ event: string; data: unknown } | null>(null);
  let eventSource: EventSource | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  const listeners = new Map<string, Set<(data: unknown) => void>>();

  function connect() {
    if (eventSource) return;

    state.value = 'connecting';
    eventSource = new EventSource(url);

    eventSource.onopen = () => {
      state.value = 'connected';
    };

    eventSource.onerror = () => {
      state.value = 'disconnected';
      cleanup();
      // Reconnect after 3s
      reconnectTimer = setTimeout(connect, 3000);
    };

    // Listen for all event types
    eventSource.onmessage = (event) => {
      handleEvent('message', event.data);
    };

    // Register specific event handlers
    for (const eventType of ['connected', 'file:changed', 'file:added', 'session:active', 'session:idle', 'session:ended', 'message:new', 'todos:updated', 'stats:tick']) {
      eventSource.addEventListener(eventType, (event) => {
        handleEvent(eventType, (event as MessageEvent).data);
      });
    }
  }

  function handleEvent(event: string, rawData: string) {
    let data: unknown;
    try {
      data = JSON.parse(rawData);
    } catch {
      data = rawData;
    }

    lastEvent.value = { event, data };

    const handlers = listeners.get(event);
    if (handlers) {
      for (const handler of handlers) {
        handler(data);
      }
    }
  }

  function on(event: string, handler: (data: unknown) => void) {
    if (!listeners.has(event)) {
      listeners.set(event, new Set());
    }
    listeners.get(event)!.add(handler);
  }

  function off(event: string, handler: (data: unknown) => void) {
    listeners.get(event)?.delete(handler);
  }

  function cleanup() {
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
  }

  function disconnect() {
    cleanup();
    state.value = 'disconnected';
  }

  onUnmounted(disconnect);

  return { state, lastEvent, connect, disconnect, on, off };
}
