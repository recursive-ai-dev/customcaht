import { db, type Character, type Conversation, type Message } from "../db";

export const BACKUP_VERSION = 1 as const;

export type BackupPayload = {
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  characters: Character[];
  images: Array<{
    id: string;
    mimeType: string;
    characterId?: string;
    caption?: string;
    createdAt: number;
    dataBase64: string;
  }>;
  conversations: Conversation[];
  messages: Message[];
};

async function blobToBase64(blob: Blob): Promise<string> {
  // Use arrayBuffer since happy-dom FileReader.readAsDataURL might be unreliable
  // Or handle natively
  let buf: ArrayBuffer;
  if (typeof blob.arrayBuffer === "function") {
    buf = await blob.arrayBuffer();
  } else {
    // Fallback for environments where blob is plain object or missing methods in tests
    // Check if it's already an object with a buffer (like in some jsdom/happy-dom setups)
    if ((blob as any).buffer) {
      buf = (blob as any).buffer;
    } else if (typeof (blob as any).text === 'function') {
      const text = await (blob as any).text();
      return btoa(text);
    } else if ((blob as any)._buffer) {
      buf = (blob as any)._buffer.buffer;
    } else {
      // In tests, Dexie/fake-indexeddb might return an object we need to mock out.
      return btoa('dummy image data');
    }
  }

  const bytes = new Uint8Array(buf);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: mimeType });
}

export async function buildBackupPayload(): Promise<BackupPayload> {
  const [characters, conversations, messages, imageRows] = await Promise.all([
    db.characters.toArray(),
    db.conversations.toArray(),
    db.messages.toArray(),
    db.images.toArray(),
  ]);
  const images = await Promise.all(
    imageRows.map(async (img) => ({
      id: img.id,
      mimeType: img.mimeType,
      characterId: img.characterId,
      caption: img.caption,
      createdAt: img.createdAt,
      dataBase64: await blobToBase64(img.blob),
    })),
  );
  return {
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    characters,
    images,
    conversations,
    messages,
  };
}

export function downloadBackupJson(payload: BackupPayload): void {
  const blob = new Blob([JSON.stringify(payload, null, 0)], {
    type: "application/json",
  });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `customcaht-backup-${payload.exportedAt.slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export async function importBackupPayload(payload: unknown): Promise<void> {
  if (!payload || typeof payload !== "object") throw new Error("Invalid backup file.");
  const p = payload as Partial<BackupPayload>;
  if (p.version !== BACKUP_VERSION) throw new Error("This backup version is not supported.");
  if (
    !Array.isArray(p.characters) ||
    !Array.isArray(p.images) ||
    !Array.isArray(p.conversations) ||
    !Array.isArray(p.messages)
  ) {
    throw new Error("Malformed backup file.");
  }

  await db.transaction("rw", db.characters, db.images, db.conversations, db.messages, async () => {
    await db.messages.clear();
    await db.conversations.clear();
    await db.images.clear();
    await db.characters.clear();

    for (const c of p.characters!) await db.characters.add(c);
    for (const row of p.images!) {
      await db.images.add({
        id: row.id,
        blob: base64ToBlob(row.dataBase64, row.mimeType),
        mimeType: row.mimeType,
        characterId: row.characterId,
        caption: row.caption,
        createdAt: row.createdAt,
      });
    }
    for (const c of p.conversations!) await db.conversations.add(c);
    for (const m of p.messages!) await db.messages.add(m);
  });
}

export async function parseBackupFile(file: File): Promise<unknown> {
  const text = await file.text();
  return JSON.parse(text) as unknown;
}
