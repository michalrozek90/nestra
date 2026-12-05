import { ShoppingCatalogScreen } from '@/features/shopping/catalog/shopping-catalog-screen';
import { useAuth } from '@/infrastructure/auth/auth-provider';

export default function ShoppingCatalogRoute() {
  const { user } = useAuth();

  return user ? <ShoppingCatalogScreen key={user.id} userId={user.id} /> : null;
}
