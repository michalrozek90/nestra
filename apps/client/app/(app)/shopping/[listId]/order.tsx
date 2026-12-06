import { useLocalSearchParams } from 'expo-router';

import { ShoppingListOrderScreen } from '@/features/shopping/components/shopping-list-order-screen';
import { useAuth } from '@/infrastructure/auth/auth-provider';

export default function ShoppingListOrderRoute() {
  const { user } = useAuth();
  const { listId } = useLocalSearchParams<{ listId?: string | string[] }>();
  const selectedListId = Array.isArray(listId) ? listId[0] : listId;

  if (!user || selectedListId === undefined) {
    return null;
  }

  return (
    <ShoppingListOrderScreen
      key={`${user.id}:${selectedListId}`}
      listId={selectedListId}
      userId={user.id}
    />
  );
}
