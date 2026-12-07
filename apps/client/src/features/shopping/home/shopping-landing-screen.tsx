import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { spacing } from '@/theme/tokens';

import { useResolvedActiveShoppingList } from '../active-shopping-list';
import { useShoppingFocusRecovery } from '../api/use-shopping-focus-recovery';
import { ShoppingAddProductSection } from '../components/shopping-add-product-panel';
import { ShoppingProductListSection } from '../components/shopping-product-list-screen';
import { ShoppingSettingsEntry } from '../settings/shopping-settings-entry';
import { ShoppingActiveListBar } from './shopping-active-list-bar';
import { ShoppingHomeSection } from './shopping-home-screen';

export function ShoppingLandingScreen({ userId }: { readonly userId: string }) {
  useShoppingFocusRecovery(userId);
  const { selectedList } = useResolvedActiveShoppingList();

  return (
    <Screen>
      <View style={styles.content}>
        <ShoppingAddProductSection leadingContent={<ShoppingActiveListBar userId={userId} />} />
        <ShoppingProductListSection
          key={selectedList?.id ?? 'no-active-list'}
          layout="embedded"
          showsListIdentity={false}
        />
        <ShoppingSettingsEntry />
        <ShoppingHomeSection userId={userId} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xl,
  },
});
