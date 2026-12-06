import { StyleSheet, View } from 'react-native';

import { Screen } from '@/components/screen';
import { spacing } from '@/theme/tokens';

import { ShoppingAddProductSection } from '../components/shopping-add-product-panel';
import { ShoppingHomeSection } from './shopping-home-screen';

export function ShoppingLandingScreen({ userId }: { readonly userId: string }) {
  return (
    <Screen>
      <View style={styles.content}>
        <ShoppingAddProductSection />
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
