import { useLocalSearchParams } from 'expo-router';

import { ManualOrderScreen } from '@/features/shopping/manual-order/manual-order-screen';
import { useAuth } from '@/infrastructure/auth/auth-provider';

export default function ShoppingListManualOrderRoute() {
  const { user } = useAuth();
  const { listId } = useLocalSearchParams<{ listId?: string | string[] }>();
  const selectedListId = Array.isArray(listId) ? listId[0] : listId;

  if (!user || selectedListId === undefined) {
    return null;
  }

  return (
    <ManualOrderScreen
      key={`${user.id}:${selectedListId}`}
      listId={selectedListId}
      userId={user.id}
    />
  );
}
