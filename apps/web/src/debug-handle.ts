// Gives e2e tests a way in (window.__clg). Only the dev server and `vite build --mode e2e` set it;
// in the default production build the condition is a constant false and the assignment is dropped.
export function exposeDebugHandle(handle: Record<string, unknown>): void {
  if (import.meta.env.DEV || import.meta.env.MODE === 'e2e') window.__clg = handle;
}
