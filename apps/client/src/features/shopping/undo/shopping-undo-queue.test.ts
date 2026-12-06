import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ShoppingUndoQueue, type ShoppingRemoval } from './shopping-undo-queue';

const milk = {
  kind: 'list-item',
  containerId: 'groceries',
  id: 'milk',
  name: 'Milk',
} as const;
const tea = { ...milk, id: 'tea', name: 'Tea' } as const;
const groceries = { kind: 'list', id: 'groceries', name: 'Groceries' } as const;
const breakfast = { kind: 'preset', id: 'breakfast', name: 'Breakfast' } as const;
const oats = {
  kind: 'preset-entry',
  containerId: breakfast.id,
  id: 'oats',
  name: 'Oats',
} as const;
const apples = { ...oats, id: 'apples', name: 'Apples' } as const;

describe('ShoppingUndoQueue', () => {
  let queue: ShoppingUndoQueue;

  function activeBatchId() {
    const activeBatch = queue.getSnapshot().activeBatch;
    if (!activeBatch) {
      throw new Error('Expected an active undo batch.');
    }
    return activeBatch.id;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    queue = new ShoppingUndoQueue();
  });

  afterEach(() => {
    queue.reset();
    vi.useRealTimers();
  });

  it('starts a new batch when a purchase follows an edit removal on the same list', async () => {
    const commit = vi.fn(() => Promise.resolve());
    const purchasedMilk = { ...milk, intent: 'purchase' as const };
    const removedTea = { ...tea, intent: 'remove' as const };

    queue.scheduleRemoval(removedTea, commit);
    const firstBatchId = activeBatchId();
    queue.scheduleRemoval(purchasedMilk, commit);
    const secondBatchId = activeBatchId();

    expect(firstBatchId).not.toBe(secondBatchId);
    expect(queue.getSnapshot().activeBatch?.count).toBe(1);
  });

  it.each([
    [milk, tea],
    [oats, apples],
  ])(
    'batches rows in one container for five seconds after the last removal',
    async (first, next) => {
      const commit = vi.fn(() => Promise.resolve());
      queue.scheduleRemoval(first, commit);
      const originalBatchId = activeBatchId();
      await vi.advanceTimersByTimeAsync(4_999);

      queue.scheduleRemoval(next, commit);
      expect(queue.getSnapshot().activeBatch).toEqual({
        id: originalBatchId,
        firstRemoval: first,
        count: 2,
      });
      await vi.advanceTimersByTimeAsync(4_999);
      expect(commit).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      expect(queue.getSnapshot().activeBatch).toBeNull();
      expect(queue.getSnapshot().pendingRemovals).toEqual([]);
      expect(commit).toHaveBeenCalledTimes(2);
    },
  );

  it('reveals every original row, with its quantity and position, when the batch is undone', async () => {
    const rows = [
      { ...milk, position: 0, quantity: 3 },
      { id: 'flour', position: 1, quantity: 1 },
      { ...tea, position: 2, quantity: 4 },
    ];
    const visibleRows = () =>
      rows.filter(({ id }) =>
        queue.getSnapshot().pendingRemovals.every((removal) => removal.id !== id),
      );
    const commit = vi.fn(() => Promise.resolve());
    queue.scheduleRemoval(milk, commit);
    queue.scheduleRemoval(tea, commit);
    expect(visibleRows()).toEqual([rows[1]]);

    queue.undo(activeBatchId());
    await vi.advanceTimersByTimeAsync(5_000);
    expect(visibleRows()).toEqual(rows);
    expect(queue.getSnapshot().activeBatch).toBeNull();
    expect(commit).not.toHaveBeenCalled();
  });

  it.each<[ShoppingRemoval, ShoppingRemoval]>([
    [milk, { ...tea, containerId: 'party' }],
    [milk, oats],
    [milk, groceries],
    [groceries, tea],
    [oats, breakfast],
    [groceries, breakfast],
  ])('finalizes the old batch when the next removal is incompatible', async (first, next) => {
    const commitFirst = vi.fn(() => Promise.resolve());
    const commitNext = vi.fn(() => Promise.resolve());
    queue.scheduleRemoval(first, commitFirst);
    const previousBatchId = activeBatchId();
    queue.scheduleRemoval(next, commitNext);

    expect(commitFirst).toHaveBeenCalledOnce();
    expect(queue.getSnapshot().activeBatch).toMatchObject({ firstRemoval: next, count: 1 });
    queue.undo(previousBatchId);
    expect(queue.getSnapshot().activeBatch?.firstRemoval).toEqual(next);

    queue.undo(activeBatchId());
    await vi.advanceTimersByTimeAsync(5_000);
    expect(commitNext).not.toHaveBeenCalled();
    expect(queue.getSnapshot().pendingRemovals).toEqual([]);
  });

  it.each([groceries, breakfast])(
    'undoes deletion without changing the original entity',
    async (entity) => {
      const record = {
        ...entity,
        createdAt: '2026-03-01T10:00:00Z',
        storeProfileId: 'preferred-store',
        rows: [{ id: 'rice', quantity: 8, position: 2 }],
      };
      const visibleRecord = () =>
        queue.getSnapshot().pendingRemovals.some(({ id }) => id === record.id) ? null : record;
      const commit = vi.fn(() => Promise.resolve());
      queue.scheduleRemoval(entity, commit);
      expect(visibleRecord()).toBeNull();

      queue.undo(activeBatchId());
      await vi.advanceTimersByTimeAsync(5_000);
      expect(visibleRecord()).toBe(record);
      expect(commit).not.toHaveBeenCalled();
    },
  );

  it('ignores repeated events for the same pending row without extending the deadline', async () => {
    const commit = vi.fn(() => Promise.resolve());
    queue.scheduleRemoval(milk, commit);
    await vi.advanceTimersByTimeAsync(4_999);
    queue.scheduleRemoval(milk, commit);

    expect(queue.getSnapshot().activeBatch?.count).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(commit).toHaveBeenCalledOnce();
  });

  it('does not undo an expired action when the timer callback has been delayed', async () => {
    const commit = vi.fn(() => Promise.resolve());
    queue.scheduleRemoval(milk, commit);

    vi.setSystemTime(Date.now() + 5_000);
    queue.undo(activeBatchId());

    expect(commit).toHaveBeenCalledOnce();
    expect(queue.getSnapshot().activeBatch).toBeNull();
  });

  it('commits and waits for pending removals before an incompatible mutation continues', async () => {
    let finishCommit: (() => void) | undefined;
    const commit = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          finishCommit = resolve;
        }),
    );
    queue.scheduleRemoval(milk, commit);

    const commitPending = queue.commitPendingRemovals();
    expect(queue.getSnapshot().activeBatch).toBeNull();
    expect(queue.getSnapshot().pendingRemovals).toEqual([milk]);
    expect(commit).toHaveBeenCalledOnce();

    finishCommit?.();
    await commitPending;
    expect(queue.getSnapshot().pendingRemovals).toEqual([]);
  });

  it('keeps committing removals in order and reveals a target if its commit fails', async () => {
    const commitFirst = vi.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          setTimeout(() => reject(new Error('Shopping mutation failed.')), 6_000);
        }),
    );
    const commitSecond = vi.fn(() => Promise.resolve());
    const commitThird = vi.fn(() => Promise.resolve());
    queue.scheduleRemoval(milk, commitFirst);
    queue.scheduleRemoval(tea, commitSecond);
    queue.scheduleRemoval(groceries, commitThird);

    await vi.advanceTimersByTimeAsync(5_000);
    expect(commitFirst).toHaveBeenCalledOnce();
    expect(commitSecond).not.toHaveBeenCalled();
    expect(commitThird).not.toHaveBeenCalled();
    expect(queue.getSnapshot().pendingRemovals).toEqual([milk, tea, groceries]);

    await vi.advanceTimersByTimeAsync(1_000);
    expect(commitSecond).toHaveBeenCalledBefore(commitThird);
    expect(queue.getSnapshot().pendingRemovals).toEqual([]);
    expect(queue.getSnapshot().hasCommitError).toBe(true);
    queue.dismissError();
    expect(queue.getSnapshot().hasCommitError).toBe(false);
  });

  it('drops deferred work when the Shopping layout unmounts', async () => {
    const commitFirst = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          setTimeout(resolve, 1_000);
        }),
    );
    const commitQueued = vi.fn(() => Promise.resolve());
    const commitActive = vi.fn(() => Promise.resolve());
    queue.scheduleRemoval(milk, commitFirst);
    queue.scheduleRemoval(tea, commitQueued);
    queue.scheduleRemoval(groceries, commitActive);
    queue.reset();

    await vi.advanceTimersByTimeAsync(5_000);
    expect(queue.getSnapshot()).toEqual({
      activeBatch: null,
      pendingRemovals: [],
      hasCommitError: false,
    });
    expect(commitQueued).not.toHaveBeenCalled();
    expect(commitActive).not.toHaveBeenCalled();
  });
});
