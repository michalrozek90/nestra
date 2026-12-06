import { ShoppingLibraryScreen } from '@/features/shopping/library/shopping-library-screen';
import { useAuth } from '@/infrastructure/auth/auth-provider';

export default function ShoppingLibraryRoute() {
  const { user } = useAuth();

  return user ? <ShoppingLibraryScreen key={user.id} userId={user.id} /> : null;
}
