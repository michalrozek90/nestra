import type { ShoppingProduct } from '@nestra/contracts';
import { StyleSheet, View } from 'react-native';
import { IconButton, Text } from 'react-native-paper';

import { sizes, spacing } from '@/theme/tokens';

import { rememberedProductRowAccessibilityLabels } from './remembered-product-row-accessibility';

type RememberedProductRowProps = {
  readonly changeCategoryLabel: string;
  readonly isDisabled: boolean;
  readonly onChangeCategory: () => void;
  readonly onRemove: () => void;
  readonly onRename: () => void;
  readonly product: Pick<ShoppingProduct, 'id' | 'name'>;
  readonly removeLabel: string;
  readonly renameLabel: string;
};

export function RememberedProductRow({
  changeCategoryLabel,
  isDisabled,
  onChangeCategory,
  onRemove,
  onRename,
  product,
  removeLabel,
  renameLabel,
}: RememberedProductRowProps) {
  const accessibility = rememberedProductRowAccessibilityLabels({
    changeCategoryLabel,
    productName: product.name,
    removeLabel,
    renameLabel,
  });

  return (
    <View style={styles.row}>
      <Text ellipsizeMode="tail" numberOfLines={1} style={styles.name}>
        {product.name}
      </Text>
      <View style={styles.actions}>
        <IconButton
          accessibilityLabel={accessibility.rename}
          disabled={isDisabled}
          icon="pencil"
          onPress={onRename}
        />
        <IconButton
          accessibilityLabel={accessibility.changeCategory}
          disabled={isDisabled}
          icon="tag"
          onPress={onChangeCategory}
        />
        <IconButton
          accessibilityLabel={accessibility.remove}
          disabled={isDisabled}
          icon="delete"
          onPress={onRemove}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    flexShrink: 0,
    marginHorizontal: -spacing.sm,
  },
  name: {
    flex: 1,
    flexShrink: 1,
    minHeight: sizes.minimumTouchTarget,
    textAlignVertical: 'center',
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: sizes.minimumTouchTarget,
  },
});
