import { useAuth } from '@/infrastructure/auth/auth-provider';

import { ShoppingLandingScreen } from '@/features/shopping/home/shopping-landing-screen';

export default function ShoppingScreen() {
  const { user } = useAuth();

  return user ? <ShoppingLandingScreen key={user.id} userId={user.id} /> : null;
}
