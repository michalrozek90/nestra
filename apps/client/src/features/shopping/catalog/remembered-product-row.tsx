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
      <View style={styles.nameContainer}>
        <Text ellipsizeMode="tail" numberOfLines={1} style={styles.name}>
          {product.name}
        </Text>
      </View>
      <View style={styles.actions}>
        <IconButton
          accessibilityLabel={accessibility.rename}
          disabled={isDisabled}
          icon="pencil"
          onPress={onRename}
          style={styles.actionButton}
        />
        <IconButton
          accessibilityLabel={accessibility.changeCategory}
          disabled={isDisabled}
          icon="tag"
          onPress={onChangeCategory}
          style={styles.actionButton}
        />
        <IconButton
          accessibilityLabel={accessibility.remove}
          disabled={isDisabled}
          icon="delete"
          onPress={onRemove}
          style={styles.actionButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actionButton: {
    height: sizes.minimumTouchTarget,
    margin: 0,
    width: sizes.minimumTouchTarget,
  },
  actions: {
    alignItems: 'center',
    flexDirection: 'row',
    flexShrink: 0,
  },
  name: {
    flexShrink: 1,
  },
  nameContainer: {
    flex: 1,
    justifyContent: 'center',
    minHeight: sizes.minimumTouchTarget,
    minWidth: 0,
    overflow: 'hidden',
    paddingRight: spacing.sm,
  },
  row: {
    alignItems: 'center',
    alignSelf: 'stretch',
    flexDirection: 'row',
    minHeight: sizes.minimumTouchTarget,
    overflow: 'hidden',
  },
});
