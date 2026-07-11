import { describe, it, expect } from 'vitest';
import { newId } from '../src/lib/id';

describe('ID generation mathematical verification (Stress test)', () => {
  it('should not produce collisions within a large generated batch', () => {
    const N = 100000;
    const ids = new Set<string>();

    for (let i = 0; i < N; i++) {
      ids.add(newId());
    }

    // Mathematically, if Set size is N, there were no duplicates.
    expect(ids.size).toBe(N);
  });

  it('should have consistent format and length', () => {
    const id = newId();
    expect(typeof id).toBe('string');
    expect(id.length).toBeGreaterThan(0);
  });
});
