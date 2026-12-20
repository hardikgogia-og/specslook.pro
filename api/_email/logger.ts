import fs from 'fs';
import path from 'path';
import type { EmailEventKey, EmailLogEntry, EmailRecipientRole } from './types';

const LOG_FILE_PATH = path.join(process.cwd(), 'data', 'email_logs.json');
const MAX_LOGS_KEPT = 1000;

// In-memory store shared within warm serverless instance / Node process
const memoryLogs = new Map<string, EmailLogEntry>();
let loadedFromDisk = false;

function ensureLoaded(): void {
  if (loadedFromDisk) return;
  loadedFromDisk = true;
  try {
    if (fs.existsSync(LOG_FILE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(LOG_FILE_PATH, 'utf-8'));
      if (Array.isArray(parsed)) {
        for (const entry of parsed) {
          if (entry && typeof entry.idempotencyKey === 'string') {
            memoryLogs.set(entry.idempotencyKey, entry);
          }
        }
      }
    }
  } catch (err) {
    console.warn('[email-logger] Could not load email_logs.json (continuing in-memory):', err instanceof Error ? err.message : String(err));
  }
}

function persistToDisk(): void {
  try {
    const dir = path.dirname(LOG_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const entries = Array.from(memoryLogs.values())
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
      .slice(0, MAX_LOGS_KEPT);
    fs.writeFileSync(LOG_FILE_PATH, JSON.stringify(entries, null, 2), 'utf-8');
  } catch {
    // Graceful no-op on read-only serverless filesystems (Vercel)
  }
}

export function getEmailLog(idempotencyKey: string): EmailLogEntry | undefined {
  ensureLoaded();
  return memoryLogs.get(idempotencyKey);
}

export function hasBeenSent(idempotencyKey: string): boolean {
  const existing = getEmailLog(idempotencyKey);
  return existing?.status === 'sent';
}

export function recordEmailAttemptStart(params: {
  idempotencyKey: string;
  event: EmailEventKey;
  role: EmailRecipientRole;
  orderId?: string;
  transactionId?: string;
  recipient: string;
  subject: string;
}): EmailLogEntry {
  ensureLoaded();
  const now = new Date().toISOString();
  const existing = memoryLogs.get(params.idempotencyKey);
  const entry: EmailLogEntry = {
    idempotencyKey: params.idempotencyKey,
    event: params.event,
    role: params.role,
    orderId: params.orderId,
    transactionId: params.transactionId,
    recipient: params.recipient,
    subject: params.subject,
    status: 'sending',
    attempts: (existing?.attempts || 0) + 1,
    resendMessageId: existing?.resendMessageId,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };
  memoryLogs.set(params.idempotencyKey, entry);
  persistToDisk();
  return entry;
}

export function recordEmailResult(
  idempotencyKey: string,
  status: 'sent' | 'failed' | 'skipped',
  meta?: { resendMessageId?: string; error?: string; attempts?: number }
): EmailLogEntry | undefined {
  ensureLoaded();
  const existing = memoryLogs.get(idempotencyKey);
  if (!existing) return undefined;
  const updated: EmailLogEntry = {
    ...existing,
    status,
    attempts: meta?.attempts ?? existing.attempts,
    resendMessageId: meta?.resendMessageId ?? existing.resendMessageId,
    error: status === 'failed' || status === 'skipped' ? meta?.error : undefined,
    updatedAt: new Date().toISOString(),
  };
  memoryLogs.set(idempotencyKey, updated);
  persistToDisk();
  return updated;
}

export function listEmailLogs(filter?: {
  orderId?: string;
  event?: string;
  status?: string;
  limit?: number;
}): EmailLogEntry[] {
  ensureLoaded();
  let entries = Array.from(memoryLogs.values());
  if (filter?.orderId) {
    const q = filter.orderId.toLowerCase();
    entries = entries.filter(
      (e) =>
        (e.orderId && e.orderId.toLowerCase() === q) ||
        (e.transactionId && e.transactionId.toLowerCase() === q)
    );
  }
  if (filter?.event) {
    entries = entries.filter((e) => e.event === filter.event);
  }
  if (filter?.status) {
    entries = entries.filter((e) => e.status === filter.status);
  }
  entries.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return entries.slice(0, Math.min(200, Math.max(1, filter?.limit || 50)));
}

export function clearEmailLogsForTest(): void {
  memoryLogs.clear();
  loadedFromDisk = true;
}
