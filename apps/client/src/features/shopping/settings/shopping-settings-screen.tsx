import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { IconButton } from 'react-native-paper';

import { Header } from '@/components/header';
import { Screen } from '@/components/screen';
import { SettingsRow } from '@/components/settings-row';
import { spacing } from '@/theme/tokens';

export function ShoppingSettingsScreen() {
  const { t } = useTranslation('shoppingSettings');
  const { t: tSettings } = useTranslation('settings');
  const router = useRouter();

  function leaveSettings() {
    if (router.canGoBack()) {
      router.back();
      return;
    }

    router.dismissTo('/shopping');
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <IconButton accessibilityLabel={t('back')} icon="arrow-left" onPress={leaveSettings} />
        <View style={styles.title}>
          <Header description={t('description')} title={t('title')} />
        </View>
      </View>
      <SettingsRow
        description={t('catalogDescription')}
        onPress={() => router.push('/settings/shopping-catalog')}
        title={t('catalog')}
      />
      <SettingsRow
        description={tSettings('storeProfiles.entryDescription')}
        onPress={() => router.push('/settings/store-sorting-profiles')}
        title={tSettings('storeProfiles.title')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { flex: 1 },
  topBar: { alignItems: 'center', flexDirection: 'row', marginHorizontal: -spacing.sm },
});
