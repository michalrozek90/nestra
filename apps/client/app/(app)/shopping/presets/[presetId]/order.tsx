import { useLocalSearchParams } from 'expo-router';

import { ShoppingPresetOrderScreen } from '@/features/shopping/presets/shopping-preset-order-screen';
import { useAuth } from '@/infrastructure/auth/auth-provider';

export default function ShoppingPresetOrderRoute() {
  const { user } = useAuth();
  const { presetId } = useLocalSearchParams<{ presetId?: string | string[] }>();
  const selectedPresetId = Array.isArray(presetId) ? presetId[0] : presetId;

  if (!user || selectedPresetId === undefined) {
    return null;
  }

  return (
    <ShoppingPresetOrderScreen
      key={`${user.id}:${selectedPresetId}:order`}
      presetId={selectedPresetId}
      userId={user.id}
    />
  );
}
