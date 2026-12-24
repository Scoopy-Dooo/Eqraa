/**
 * Background Sync API type declarations.
 * The spec is in WHATWG but not yet in TypeScript's lib.dom, so we declare
 * the minimum needed to avoid "Property 'sync' does not exist" errors.
 * https://developer.mozilla.org/en-US/docs/Web/API/Background_Synchronization_API
 */
interface SyncManager {
  register(tag: string): Promise<void>;
  getTags(): Promise<string[]>;
}

interface ServiceWorkerRegistration {
  readonly sync: SyncManager;
}

// Window guard used in enqueue() — browsers without Background Sync won't have it
interface Window {
  SyncManager?: typeof SyncManager;
}
