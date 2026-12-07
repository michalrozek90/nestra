import { Stack } from 'expo-router';

import { ActiveShoppingListProvider } from '@/features/shopping/active-shopping-list';
import { ShoppingUndoProvider } from '@/features/shopping/undo/shopping-undo-provider';

export default function ShoppingLayout() {
  return (
    <ShoppingUndoProvider>
      <ActiveShoppingListProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </ActiveShoppingListProvider>
    </ShoppingUndoProvider>
  );
}
