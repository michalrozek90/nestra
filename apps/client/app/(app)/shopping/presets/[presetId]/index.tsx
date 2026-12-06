import { useLocalSearchParams } from 'expo-router';

import { ShoppingPresetScreen } from '@/features/shopping/presets/shopping-preset-screen';
import { useAuth } from '@/infrastructure/auth/auth-provider';

export default function ShoppingPresetRoute() {
  const { user } = useAuth();
  const { presetId } = useLocalSearchParams<{ presetId?: string | string[] }>();
  const selectedPresetId = Array.isArray(presetId) ? presetId[0] : presetId;

  if (!user || selectedPresetId === undefined) {
    return null;
  }

  return (
    <ShoppingPresetScreen
      key={`${user.id}:${selectedPresetId}`}
      presetId={selectedPresetId}
      userId={user.id}
    />
  );
}
