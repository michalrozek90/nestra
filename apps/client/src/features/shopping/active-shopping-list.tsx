import type { ShoppingListSummary } from '@nestra/contracts';
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react';

import { useAuth } from '@/infrastructure/auth/auth-provider';

import { useShoppingListsQuery } from './api/use-shopping-queries';
import { visibleShoppingLists } from './home/shopping-home-state';
import { resolveSelectedShoppingList } from './resolve-selected-shopping-list';
import { useShoppingUndo } from './undo/shopping-undo-provider';

type ActiveShoppingListSelection = {
  readonly preferredListId: string | null;
  readonly selectList: (listId: string) => void;
};

const ActiveShoppingListContext = createContext<ActiveShoppingListSelection | null>(null);

export function ActiveShoppingListProvider({ children }: PropsWithChildren) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [preferredListIdByUserId, setPreferredListIdByUserId] = useState<
    Readonly<Record<string, string>>
  >({});

  const selectList = useCallback(
    (listId: string) => {
      if (userId === null) {
        return;
      }

      setPreferredListIdByUserId((current) => {
        if (current[userId] === listId) {
          return current;
        }

        return { ...current, [userId]: listId };
      });
    },
    [userId],
  );

  const preferredListId = userId === null ? null : (preferredListIdByUserId[userId] ?? null);
  const value = useMemo(() => ({ preferredListId, selectList }), [preferredListId, selectList]);

  return (
    <ActiveShoppingListContext.Provider value={value}>
      {children}
    </ActiveShoppingListContext.Provider>
  );
}

export function useActiveShoppingListSelection(): ActiveShoppingListSelection {
  return (
    useContext(ActiveShoppingListContext) ?? {
      preferredListId: null,
      selectList: () => undefined,
    }
  );
}

export function useResolvedActiveShoppingList(): {
  readonly listsQuery: ReturnType<typeof useShoppingListsQuery>;
  readonly lists: readonly ShoppingListSummary[];
  readonly selectedList: ShoppingListSummary | null;
  readonly selectList: (listId: string) => void;
} {
  const listsQuery = useShoppingListsQuery();
  const { pendingRemovals } = useShoppingUndo();
  const { preferredListId, selectList } = useActiveShoppingListSelection();
  const lists =
    listsQuery.data === undefined ? [] : visibleShoppingLists(listsQuery.data, pendingRemovals);
  const selectedList = resolveSelectedShoppingList(lists, preferredListId);

  return { listsQuery, lists, selectedList, selectList };
}
