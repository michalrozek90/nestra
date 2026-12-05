import { ManualOrderScreen } from '@/features/shopping/manual-order/manual-order-screen';
import { useAuth } from '@/infrastructure/auth/auth-provider';

export default function ShoppingOrderRoute() {
  const { user } = useAuth();

  return user ? <ManualOrderScreen key={user.id} userId={user.id} /> : null;
}
