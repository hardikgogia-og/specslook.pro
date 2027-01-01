import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const CHUNK_RELOAD_KEY = 'specslook_chunk_reload_ts';

function isChunkLoadError(err: unknown): boolean {
  const msg = String((err as { message?: string } | null)?.message || err || '');
  return (
    /Loading chunk [\w-]+ failed/i.test(msg) ||
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg) ||
    /ChunkLoadError/i.test(msg)
  );
}

function trySingleReloadForStaleChunk(): void {
  try {
    const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0');
    const now = Date.now();
    // Only auto-reload once every 30 seconds to avoid reload loops
    if (now - last > 30000) {
      sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
      window.location.reload();
    }
  } catch {
    // Ignore storage access errors in strict privacy/in-app browsers
  }
}

if (typeof window !== 'undefined') {
  // Recover seamlessly when a returning mobile tab references old chunk hashes after a new deploy
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    trySingleReloadForStaleChunk();
  });

  window.addEventListener('unhandledrejection', (event) => {
    if (isChunkLoadError(event.reason)) {
      event.preventDefault();
      trySingleReloadForStaleChunk();
    }
  });
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
