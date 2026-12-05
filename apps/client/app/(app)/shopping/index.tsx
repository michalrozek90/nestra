import { useAuth } from '@/infrastructure/auth/auth-provider';

import { ShoppingHomeScreen } from '@/features/shopping/home/shopping-home-screen';

export default function ShoppingScreen() {
  const { user } = useAuth();

  return user ? <ShoppingHomeScreen key={user.id} userId={user.id} /> : null;
}