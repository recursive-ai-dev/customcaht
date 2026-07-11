import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { db } from '../src/db';
import { newId } from '../src/lib/id';

async function renumberSortOrders(conversationId: string): Promise<void> {
  const msgs = await db.messages
    .where({ conversationId })
    .sortBy("sortOrder");
  await db.transaction("rw", db.messages, async () => {
    for (let i = 0; i < msgs.length; i++) {
      if (msgs[i]!.sortOrder !== i) {
        await db.messages.update(msgs[i]!.id, { sortOrder: i });
      }
    }
  });
}

describe('Sorting logic mathematical verification', () => {
  beforeEach(async () => {
    await db.messages.clear();
    await db.conversations.clear();
  });

  it('should renumber sortOrders to be consecutive starting from 0', async () => {
    const cid = newId();
    await db.conversations.add({ id: cid, title: 'test', createdAt: 0, updatedAt: 0 });

    const m1 = newId();
    const m2 = newId();
    const m3 = newId();

    await db.messages.bulkAdd([
      { id: m1, conversationId: cid, characterId: 'c1', body: 'A', sortOrder: 5, createdAt: 1 },
      { id: m2, conversationId: cid, characterId: 'c2', body: 'B', sortOrder: 10, createdAt: 2 },
      { id: m3, conversationId: cid, characterId: 'c3', body: 'C', sortOrder: 100, createdAt: 3 },
    ]);

    await renumberSortOrders(cid);

    const msgs = await db.messages.where({ conversationId: cid }).sortBy('sortOrder');
    expect(msgs.length).toBe(3);
    expect(msgs[0].id).toBe(m1);
    expect(msgs[0].sortOrder).toBe(0);
    expect(msgs[1].id).toBe(m2);
    expect(msgs[1].sortOrder).toBe(1);
    expect(msgs[2].id).toBe(m3);
    expect(msgs[2].sortOrder).toBe(2);
  });

  it('should handle swapping elements correctly mathematically', async () => {
    const cid = newId();
    await db.conversations.add({ id: cid, title: 'test', createdAt: 0, updatedAt: 0 });

    const m1 = newId();
    const m2 = newId();
    const m3 = newId();

    await db.messages.bulkAdd([
      { id: m1, conversationId: cid, characterId: 'c1', body: 'A', sortOrder: 0, createdAt: 1 },
      { id: m2, conversationId: cid, characterId: 'c2', body: 'B', sortOrder: 1, createdAt: 2 },
      { id: m3, conversationId: cid, characterId: 'c3', body: 'C', sortOrder: 2, createdAt: 3 },
    ]);

    // Simulating moving m2 down (direction = 1) -> swaps with m3
    const msgs = await db.messages.where({ conversationId: cid }).sortBy('sortOrder');
    const msgToMove = msgs[1]; // m2
    const targetIdx = 2; // m3

    await db.transaction('rw', db.messages, async () => {
        await db.messages.update(msgToMove.id, { sortOrder: msgs[targetIdx].sortOrder });
        await db.messages.update(msgs[targetIdx].id, { sortOrder: msgToMove.sortOrder });
    });

    const msgsAfter = await db.messages.where({ conversationId: cid }).sortBy('sortOrder');
    expect(msgsAfter[0].id).toBe(m1);
    expect(msgsAfter[0].sortOrder).toBe(0);
    expect(msgsAfter[1].id).toBe(m3);
    expect(msgsAfter[1].sortOrder).toBe(1);
    expect(msgsAfter[2].id).toBe(m2);
    expect(msgsAfter[2].sortOrder).toBe(2);
  });
});
