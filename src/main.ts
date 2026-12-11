import { ipcFetch, ipc, invokeIpc, listenIpc } from './api/ipc';

// Install native IPC bridge before legacy UI modules run.
// Legacy modules call apiFetch(endpoint, options); it now routes to Tauri commands.
const bridge = { ipc, invoke: invokeIpc, listen: listenIpc, fetch: ipcFetch };
(window as unknown as Record<string, unknown>).azmeusIpc = bridge;
(window as unknown as Record<string, unknown>).__azmeusIpcFetch = ipcFetch;
