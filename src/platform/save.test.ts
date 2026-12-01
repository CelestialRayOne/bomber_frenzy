import { describe, expect, it } from 'vitest';
import { defaultProgress } from '../core/progress';
import { parseProgress, sanitizeProgress } from './save';

describe('save: level progression (owner: no jumping ahead)', () => {
  it('a save that skipped levels (the testing level jump) comes back to the first level not cleared, keeping the rest', () => {
    const raw = { ...defaultProgress(), unlocked: 78, cleared: [1, 2, 3, 4, 10, 77], found: [2, 77], gold: 1234 };
    const p = sanitizeProgress(JSON.parse(JSON.stringify(raw)));
    expect(p.unlocked).toBe(5);
    expect(p.cleared).toEqual([1, 2, 3, 4, 10, 77]);
    expect(p.found).toEqual([2, 77]);
    expect(p.gold).toBe(1234);
  });

  it('a normal save keeps its place: the level after the last one cleared', () => {
    expect(parseProgress(JSON.stringify({ ...defaultProgress(), unlocked: 4, cleared: [1, 2, 3] })).unlocked).toBe(4);
    expect(parseProgress(JSON.stringify({ ...defaultProgress(), unlocked: 1, cleared: [] })).unlocked).toBe(1);
    expect(parseProgress(null).unlocked).toBe(1);
  });
});
