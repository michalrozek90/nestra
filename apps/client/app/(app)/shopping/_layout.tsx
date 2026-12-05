import { Stack } from 'expo-router';

import { ShoppingUndoProvider } from '@/features/shopping/undo/shopping-undo-provider';

export default function ShoppingLayout() {
  return (
    <ShoppingUndoProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </ShoppingUndoProvider>
  );
}
