import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { db } from '../src/db';
import { newId } from '../src/lib/id';

describe('Database Integration & Stress Test', () => {
  beforeEach(async () => {
    await db.messages.clear();
    await db.conversations.clear();
    await db.characters.clear();
    await db.images.clear();
  });

  it('should handle large batches of insertions and selections without failure', async () => {
    const cid = newId();
    await db.conversations.add({ id: cid, title: 'stress test conv', createdAt: 0, updatedAt: 0 });

    const numMessages = 5000;
    const messagesToAdd = [];

    for (let i = 0; i < numMessages; i++) {
      messagesToAdd.push({
        id: newId(),
        conversationId: cid,
        characterId: 'char-1',
        body: `Line ${i}`,
        sortOrder: i,
        createdAt: i,
      });
    }

    const tStart = performance.now();
    await db.messages.bulkAdd(messagesToAdd);
    const tEnd = performance.now();

    const count = await db.messages.count();
    expect(count).toBe(numMessages);

    // ensure it queries correctly
    const allMsgs = await db.messages.where({ conversationId: cid }).sortBy('sortOrder');
    expect(allMsgs.length).toBe(numMessages);
    expect(allMsgs[0].body).toBe('Line 0');
    expect(allMsgs[numMessages - 1].body).toBe(`Line ${numMessages - 1}`);
  });
});
