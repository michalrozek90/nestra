import { useLocalSearchParams } from 'expo-router';

import { ShoppingListScreen } from '@/features/shopping/home/shopping-list-screen';
import { useAuth } from '@/infrastructure/auth/auth-provider';

export default function ShoppingListRoute() {
  const { user } = useAuth();
  const { listId } = useLocalSearchParams<{ listId?: string | string[] }>();
  const selectedListId = Array.isArray(listId) ? listId[0] : listId;

  if (!user || selectedListId === undefined) {
    return null;
  }

  return (
    <ShoppingListScreen
      key={`${user.id}:${selectedListId}`}
      listId={selectedListId}
      userId={user.id}
    />
  );
}
