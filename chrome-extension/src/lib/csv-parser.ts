import Papa from 'papaparse';

export interface Contact {
  email?: string;
  phone?: string;
  [key: string]: string | undefined;
}

const CONTACTS_KEY = 'contacts';
const CONTACTS_EXPIRY_KEY = 'contactsExpiry';
const TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_CONTACTS_WARNING = 5000;

export function deduplicateContacts(contacts: Contact[], key: 'phone' | 'email' = 'phone'): { contacts: Contact[]; removed: number } {
  const seen = new Set<string>();
  const fieldPattern = key === 'phone' ? /phone|mobile|whatsapp|telepon|nomor|tel/i : /email|e-mail|mail/i;
  const unique = contacts.filter((contact) => {
    const field = Object.keys(contact).find((name) => fieldPattern.test(name));
    const raw = contact[key] ?? (field ? contact[field] : '') ?? '';
    const normalized = String(raw).trim().toLowerCase().replace(/[\s()+.-]/g, '');
    if (!normalized) return true;
    if (seen.has(normalized)) return false;
    seen.add(normalized);
    return true;
  });
  return { contacts: unique, removed: contacts.length - unique.length };
}

/** Parse contacts copied from a spreadsheet or pasted as one contact per line. */
export function parsePastedContacts(text: string): { headers: string[]; contacts: Contact[] } {
  const trimmed = text.trim();
  if (!trimmed) return { headers: [], contacts: [] };
  const firstLine = trimmed.split(/\r?\n/, 1)[0];
  const hasHeader = /(?:^|[\t,;])(name|nama|phone|telepon|whatsapp|mobile|email)(?:$|[\t,;])/i.test(firstLine);
  const parsed = Papa.parse<string[]>(trimmed, { header: hasHeader, skipEmptyLines: true, delimiter: '' });
  if (hasHeader) {
    const rows = parsed.data as unknown as Record<string, string>[];
    const headers = parsed.meta.fields ?? [];
    return { headers, contacts: rows.map((row) => ({ ...row })) };
  }
  const rows = parsed.data as string[][];
  const width = Math.max(1, ...rows.map((row) => row.length));
  const headers = width === 1 ? ['Phone'] : ['Name', 'Phone', 'Email'].slice(0, width);
  const contacts = rows.map((row) => {
    if (width === 1) return { Phone: String(row[0] ?? '').trim() };
    const contact: Contact = {};
    headers.forEach((header, index) => { contact[header] = String(row[index] ?? '').trim(); });
    return contact;
  }).filter((contact) => Object.values(contact).some((value) => Boolean(value?.trim())));
  return { headers, contacts };
}

export function parseCSV(file: File): Promise<{ headers: string[]; contacts: Contact[] }> {
  return new Promise((resolve, reject) => {
    Papa.parse<Record<string, string>>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields ?? [];
        const contacts: Contact[] = results.data.map((row) => {
          const contact: Contact = {};
          for (const key of headers) {
            contact[key] = row[key] ?? '';
          }
          // Normalize phone: strip +, spaces, dashes
          if (contact.phone) {
            contact.phone = contact.phone.replace(/[\s\-+]/g, '');
          }
          return contact;
        });
        if (contacts.length > MAX_CONTACTS_WARNING) {
          console.warn(`[BulkSender] CSV has ${contacts.length} contacts — approaching chrome.storage.local 10 MB limit.`);
        }
        resolve({ headers, contacts });
      },
      error: (err: Error) => reject(err),
    });
  });
}

export async function saveContactsToStorage(contacts: Contact[]): Promise<void> {
  return new Promise((resolve) => {
    const expiry = Date.now() + TTL_MS;
    chrome.storage.local.set({ [CONTACTS_KEY]: contacts, [CONTACTS_EXPIRY_KEY]: expiry }, resolve);
  });
}

export async function loadContactsFromStorage(): Promise<Contact[] | null> {
  return new Promise((resolve) => {
    chrome.storage.local.get([CONTACTS_KEY, CONTACTS_EXPIRY_KEY], (result) => {
      const expiry = result[CONTACTS_EXPIRY_KEY] as number | undefined;
      if (!expiry || Date.now() > expiry) {
        // Expired or missing — clear and return null
        chrome.storage.local.remove([CONTACTS_KEY, CONTACTS_EXPIRY_KEY], () => resolve(null));
      } else {
        resolve((result[CONTACTS_KEY] as Contact[]) ?? null);
      }
    });
  });
}

/**
 * Resolve {{Variable}} placeholders using contact data.
 * Strips HTML tags from values to prevent injection.
 */
export function resolveTemplate(template: string, contact: Contact): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = contact[key] ?? contact[key.toLowerCase()] ?? '';
    // Strip HTML tags (not escape — messages are inserted as plain text)
    return String(value).replace(/<[^>]*>/g, '');
  });
}

/**
 * Resolve spin syntax: {A|B|C} → one random option.
 */
export function resolveSpin(template: string): string {
  return template.replace(/\{([^{}|]+(?:\|[^{}|]+)+)\}/g, (_, options: string) => {
    const choices = options.split('|');
    return choices[Math.floor(Math.random() * choices.length)];
  });
}

/**
 * Apply ±jitter to a base delay.
 */
export function applyJitter(baseDelayMs: number): number {
  // Apply ±30–50% random jitter
  const magnitude = 0.3 + Math.random() * 0.2;
  const jitterFactor = magnitude * (Math.random() < 0.5 ? -1 : 1);
  const jittered = baseDelayMs * (1 + jitterFactor);
  return Math.max(3000, Math.round(jittered));
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
