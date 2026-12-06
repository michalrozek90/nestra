import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type PropsWithChildren,
} from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { Snackbar } from 'react-native-paper';

import { ShoppingUndoQueue, type ShoppingRemoval } from './shopping-undo-queue';

export type { CommitShoppingRemoval, ShoppingRemoval } from './shopping-undo-queue';

const ShoppingUndoContext = createContext<ShoppingUndoQueue | null>(null);

export function ShoppingUndoProvider({ children }: PropsWithChildren) {
  const [queue] = useState(() => new ShoppingUndoQueue());

  useEffect(() => () => queue.reset(), [queue]);

  return (
    <ShoppingUndoContext.Provider value={queue}>
      <View style={styles.container}>
        {children}
        <ShoppingUndoSnackbar queue={queue} />
      </View>
    </ShoppingUndoContext.Provider>
  );
}

export function useShoppingUndo() {
  const queue = useContext(ShoppingUndoContext);
  if (!queue) {
    throw new Error('useShoppingUndo requires a ShoppingUndoProvider.');
  }
  const { pendingRemovals } = useSyncExternalStore(
    queue.subscribe,
    queue.getSnapshot,
    queue.getSnapshot,
  );

  return {
    commitPendingRemovals: queue.commitPendingRemovals,
    pendingRemovals,
    scheduleRemoval: queue.scheduleRemoval,
  };
}

function ShoppingUndoSnackbar({ queue }: { readonly queue: ShoppingUndoQueue }) {
  const { t } = useTranslation('shopping');
  const { activeBatch, hasCommitError } = useSyncExternalStore(
    queue.subscribe,
    queue.getSnapshot,
    queue.getSnapshot,
  );
  const message = activeBatch
    ? activeBatch.count > 1
      ? undoBatchMessage(activeBatch.firstRemoval, activeBatch.count, t)
      : undoRemovalMessage(activeBatch.firstRemoval, t)
    : hasCommitError
      ? t('undo.commitError')
      : '';

  return (
    <Snackbar
      action={
        activeBatch
          ? { label: t('undo.action'), onPress: () => queue.undo(activeBatch.id) }
          : { label: t('undo.dismiss'), onPress: queue.dismissError }
      }
      duration={Number.POSITIVE_INFINITY}
      onDismiss={() => undefined}
      visible={activeBatch !== null || hasCommitError}
      wrapperStyle={styles.snackbar}
    >
      {message}
    </Snackbar>
  );
}

function undoRemovalMessage(
  removal: ShoppingRemoval,
  translate: ReturnType<typeof useTranslation<'shopping'>>['t'],
): string {
  if (removal.kind === 'list-item' && removal.intent === 'purchase') {
    return translate('undo.purchased.list-item', { name: removal.name });
  }

  return translate(`undo.removed.${removal.kind}`, { name: removal.name });
}

function undoBatchMessage(
  firstRemoval: ShoppingRemoval,
  count: number,
  translate: ReturnType<typeof useTranslation<'shopping'>>['t'],
): string {
  if (firstRemoval.kind === 'list-item' && firstRemoval.intent === 'purchase') {
    return translate('undo.purchasedRows', { count });
  }

  return translate('undo.removedRows', { count });
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  snackbar: {
    alignSelf: 'center',
    maxWidth: 560,
    zIndex: 1,
  },
});
