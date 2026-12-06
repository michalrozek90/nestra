import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { spacing } from '@/theme/tokens';

import { ShoppingAddProductSection } from './shopping-add-product-panel';
import { ShoppingProductListSection } from './shopping-product-list-screen';

export function ShoppingLandingScreen() {
  return (
    <Screen contentStyle={styles.screenContent} isScrollable={false}>
      <View style={styles.content}>
        <ShoppingAddProductSection />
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
