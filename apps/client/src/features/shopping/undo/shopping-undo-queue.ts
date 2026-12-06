const SHOPPING_UNDO_WINDOW_MS = 5_000;

type ShoppingRowRemoval = {
  readonly kind: 'list-item' | 'preset-entry';
  readonly containerId: string;
  readonly id: string;
  readonly name: string;
  readonly intent?: 'purchase' | 'remove';
};

type ShoppingEntityRemoval = {
  readonly kind: 'list' | 'preset';
  readonly id: string;
  readonly name: string;
};

export type ShoppingRemoval = ShoppingRowRemoval | ShoppingEntityRemoval;
export type CommitShoppingRemoval = () => Promise<void>;

type QueuedRemoval = {
  readonly removal: ShoppingRemoval;
  readonly commit: CommitShoppingRemoval;
};

type UndoBatch = {
  readonly id: number;
  readonly expiresAtMs: number;
  readonly operations: readonly [QueuedRemoval, ...QueuedRemoval[]];
};

type UndoSnapshot = {
  readonly activeBatch: {
    readonly id: number;
    readonly firstRemoval: ShoppingRemoval;
    readonly count: number;
  } | null;
  readonly pendingRemovals: readonly ShoppingRemoval[];
  readonly hasCommitError: boolean;
};

function isRowRemoval(removal: ShoppingRemoval): removal is ShoppingRowRemoval {
  return 'containerId' in removal;
}

function listItemIntent(removal: ShoppingRowRemoval): 'purchase' | 'remove' {
  return removal.kind === 'list-item' && removal.intent === 'purchase' ? 'purchase' : 'remove';
}

function canBatch(first: ShoppingRemoval, next: ShoppingRemoval): boolean {
  if (!isRowRemoval(first) || !isRowRemoval(next)) {
    return false;
  }

  if (first.kind !== next.kind || first.containerId !== next.containerId) {
    return false;
  }

  if (first.kind === 'list-item') {
    return listItemIntent(first) === listItemIntent(next);
  }

  return true;
}

function isSameRemoval(first: ShoppingRemoval, next: ShoppingRemoval): boolean {
  return (
    first.kind === next.kind &&
    first.id === next.id &&
    (!isRowRemoval(first) || canBatch(first, next))
  );
}

export class ShoppingUndoQueue {
  private activeBatch: UndoBatch | null = null;
  private nextBatchId = 0;
  private expiryTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly committing = new Set<QueuedRemoval>();
  private commitPromise: Promise<void> | null = null;
  private readonly listeners = new Set<() => void>();
  private snapshot: UndoSnapshot = {
    activeBatch: null,
    pendingRemovals: [],
    hasCommitError: false,
  };

  readonly getSnapshot = (): UndoSnapshot => this.snapshot;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  readonly scheduleRemoval = (removal: ShoppingRemoval, commit: CommitShoppingRemoval): void => {
    if (this.snapshot.pendingRemovals.some((pending) => isSameRemoval(pending, removal))) {
      return;
    }

    const nowMs = Date.now();
    const currentBatch = this.activeBatch;
    const compatibleBatch =
      currentBatch &&
      nowMs < currentBatch.expiresAtMs &&
      canBatch(currentBatch.operations[0].removal, removal)
        ? currentBatch
        : null;

    if (!compatibleBatch) {
      this.finalizeActiveBatch();
    }

    const operation = { removal, commit };
    this.activeBatch = {
      id: compatibleBatch?.id ?? ++this.nextBatchId,
      expiresAtMs: nowMs + SHOPPING_UNDO_WINDOW_MS,
      operations: compatibleBatch ? [...compatibleBatch.operations, operation] : [operation],
    };
    clearTimeout(this.expiryTimer);
    this.expiryTimer = setTimeout(() => {
      this.finalizeActiveBatch();
      this.publish();
      void this.commitRemovals();
    }, SHOPPING_UNDO_WINDOW_MS);
    this.publish();
    void this.commitRemovals();
  };

  undo(batchId: number): void {
    if (this.activeBatch?.id !== batchId) {
      return;
    }

    if (Date.now() >= this.activeBatch.expiresAtMs) {
      this.finalizeActiveBatch();
      this.publish();
      void this.commitRemovals();
      return;
    }

    this.clearActiveBatch();
    this.publish();
  }

  readonly dismissError = (): void => {
    this.publish(false);
  };

  readonly commitPendingRemovals = async (): Promise<void> => {
    this.finalizeActiveBatch();
    this.publish();
    await this.commitRemovals();
  };

  reset(): void {
    this.clearActiveBatch();
    this.committing.clear();
    this.publish(false);
  }

  private clearActiveBatch(): void {
    clearTimeout(this.expiryTimer);
    this.expiryTimer = undefined;
    this.activeBatch = null;
  }

  private finalizeActiveBatch(): void {
    for (const operation of this.activeBatch?.operations ?? []) {
      this.committing.add(operation);
    }
    this.clearActiveBatch();
  }

  private commitRemovals(): Promise<void> {
    if (this.committing.size === 0) {
      return Promise.resolve();
    }

    this.commitPromise ??= this.runCommitRemovals().finally(() => {
      this.commitPromise = null;
    });
    return this.commitPromise;
  }

  private async runCommitRemovals(): Promise<void> {
    for (const operation of this.committing) {
      let hasCommitError = false;
      try {
        await operation.commit();
      } catch {
        hasCommitError = true;
      }

      // The Shopping layout may have unmounted while the request was in flight.
      if (this.committing.delete(operation)) {
        this.publish(hasCommitError || this.snapshot.hasCommitError);
      }
    }
  }

  private publish(hasCommitError = this.snapshot.hasCommitError): void {
    const batch = this.activeBatch;
    this.snapshot = {
      activeBatch: batch
        ? {
            id: batch.id,
            firstRemoval: batch.operations[0].removal,
            count: batch.operations.length,
          }
        : null,
      pendingRemovals: [...this.committing, ...(batch?.operations ?? [])].map(
        ({ removal }) => removal,
      ),
      hasCommitError,
    };
    for (const listener of this.listeners) {
      listener();
    }
  }
}
