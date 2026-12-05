import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useWindowDimensions } from 'react-native';

import { Button } from '@/components/button';
import { getResponsiveLayout } from '@/theme/breakpoints';

export function ShoppingSettingsEntry() {
  const { t } = useTranslation('shoppingSettings');
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isCompact = getResponsiveLayout(width) === 'compact';

  return (
    <Button
      isFullWidth={isCompact}
      label={t('open')}
      onPress={() => router.push('/shopping/settings')}
    />
  );
}
