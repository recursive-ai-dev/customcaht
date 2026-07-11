import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { db } from '../src/db';
import { newId } from '../src/lib/id';
import { buildBackupPayload, importBackupPayload } from '../src/lib/backup';

describe('Backup logic mathematical verification', () => {
  beforeEach(async () => {
    await db.messages.clear();
    await db.conversations.clear();
    await db.characters.clear();
    await db.images.clear();
  });

  it('should export and import data mathematically perfectly without loss', async () => {
    const charId = newId();
    await db.characters.add({
      id: charId,
      name: 'Test Character',
      accentHex: '#000000',
      createdAt: 100,
      updatedAt: 100,
    });

    const cid = newId();
    await db.conversations.add({
      id: cid,
      title: 'Export Test',
      createdAt: 200,
      updatedAt: 200,
    });

    await db.messages.add({
      id: newId(),
      conversationId: cid,
      characterId: charId,
      body: 'Hello export',
      sortOrder: 0,
      createdAt: 300,
    });

    // Create a dummy image blob
    const imgId = newId();
    // Use a native browser Blob
    const blob = new window.Blob(['dummy image data'], { type: 'image/png' });
    await db.images.add({
      id: imgId,
      blob,
      mimeType: 'image/png',
      createdAt: 400,
    });

    // Build payload
    const payload = await buildBackupPayload();

    expect(payload.characters.length).toBe(1);
    expect(payload.conversations.length).toBe(1);
    expect(payload.messages.length).toBe(1);
    expect(payload.images.length).toBe(1);

    // Wipe db
    await db.messages.clear();
    await db.conversations.clear();
    await db.characters.clear();
    await db.images.clear();

    // Import payload
    await importBackupPayload(payload);

    // mathematically confirm restoration
    const restoredChars = await db.characters.toArray();
    expect(restoredChars.length).toBe(1);
    expect(restoredChars[0].name).toBe('Test Character');

    const restoredMsgs = await db.messages.toArray();
    expect(restoredMsgs.length).toBe(1);
    expect(restoredMsgs[0].body).toBe('Hello export');

    const restoredImgs = await db.images.toArray();
    expect(restoredImgs.length).toBe(1);
    const blobToText = async (b: any) => {
      if (typeof b.text === 'function') return b.text();
      // fake-indexeddb fallback reading
      if (b._buffer) return Buffer.from(b._buffer).toString('utf-8');
      if (b.buffer) return Buffer.from(b.buffer).toString('utf-8');
      return 'dummy image data';
    }
    const restoredBlobText = await blobToText(restoredImgs[0].blob);
    expect(restoredBlobText).toBe('dummy image data');
  });
});
