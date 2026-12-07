import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { spacing } from '@/theme/tokens';

import { useShoppingFocusRecovery } from '../api/use-shopping-focus-recovery';
import { ShoppingAddProductSection } from '../components/shopping-add-product-panel';
import { ShoppingProductListSection } from '../components/shopping-product-list-screen';
import { ShoppingSettingsEntry } from '../settings/shopping-settings-entry';
import { ShoppingHomeSection } from './shopping-home-screen';

export function ShoppingLandingScreen({ userId }: { readonly userId: string }) {
  useShoppingFocusRecovery(userId);

  return (
    <Screen contentStyle={styles.screenContent} isScrollable={false}>
      <View style={styles.content}>
        <ShoppingAddProductSection />
        <ShoppingSettingsEntry />
        <ShoppingHomeSection userId={userId} />
        <ShoppingProductListSection layout="embedded" />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    gap: spacing.xl,
  },
  screenContent: {
    flex: 1,
  },
});
