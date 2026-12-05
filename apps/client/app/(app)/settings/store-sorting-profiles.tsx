import { useAuth } from '@/infrastructure/auth/auth-provider';
import { StoreProfilesScreen } from '@/features/shopping/store-profiles/store-profiles-screen';

export default function StoreSortingProfilesRoute() {
  const { user } = useAuth();
  return user ? <StoreProfilesScreen key={user.id} userId={user.id} /> : null;
}
