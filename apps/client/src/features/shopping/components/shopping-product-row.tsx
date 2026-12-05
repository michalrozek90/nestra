import type { ShoppingListItem } from '@nestra/contracts';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { IconButton, Text } from 'react-native-paper';

import { sizes, spacing, typography } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';
import {
  getShoppingProductRowHeightPx,
  nextShoppingListQuantity,
} from '../shopping-product-row-model';

type ShoppingProductRowProps = {
  readonly item: ShoppingListItem;
  readonly isBusy: boolean;
  readonly decreaseLabel: string;
  readonly increaseLabel: string;
  readonly editLabel: string;
  readonly quantityLabel: string;
  readonly onDecrease: () => void;
  readonly onIncrease: () => void;
  readonly onEdit: () => void;
};

export function ShoppingProductRow({
  item,
  isBusy,
  decreaseLabel,
  increaseLabel,
  editLabel,
  quantityLabel,
  onDecrease,
  onIncrease,
  onEdit,
}: ShoppingProductRowProps) {
  const theme = useNestraTheme();
  const { fontScale } = useWindowDimensions();
  const canDecrement = nextShoppingListQuantity(item.quantity, 'decrement') !== null;
  const canIncrement = nextShoppingListQuantity(item.quantity, 'increment') !== null;

  return (
    <View
      style={[
        styles.row,
        {
          borderBottomColor: theme.colors.outlineVariant,
          height: getShoppingProductRowHeightPx(fontScale),
        },
      ]}
    >
      <Pressable
        accessibilityLabel={editLabel}
        accessibilityRole="button"
        disabled={isBusy}
        onPress={onEdit}
        style={styles.nameButton}
      >
        <Text
          adjustsFontSizeToFit={false}
          ellipsizeMode="tail"
          numberOfLines={1}
          style={[styles.name, { color: theme.colors.onSurface }]}
        >
          {item.name}
        </Text>
      </Pressable>
      <IconButton
        accessibilityLabel={decreaseLabel}
        disabled={isBusy || !canDecrement}
        icon="minus"
        onPress={onDecrease}
        size={22}
        style={styles.quantityButton}
      />
      <Text
        accessibilityLabel={quantityLabel}
        adjustsFontSizeToFit={false}
        style={[styles.quantity, { color: theme.colors.onSurface }]}
      >
        {item.quantity}
      </Text>
      <IconButton
        accessibilityLabel={increaseLabel}
        disabled={isBusy || !canIncrement}
        icon="plus"
        onPress={onIncrease}
        size={22}
        style={styles.quantityButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  name: {
    ...typography.body,
  },
  // minWidth 0 lets the single-line name ellipsize inside the row instead of forcing it wider.
  nameButton: {
    alignSelf: 'stretch',
    flex: 1,
    justifyContent: 'center',
    minHeight: sizes.minimumTouchTarget,
    minWidth: 0,
    paddingRight: spacing.sm,
  },
  quantity: {
    ...typography.body,
    fontVariant: ['tabular-nums'],
    minWidth: 36,
    textAlign: 'center',
  },
  quantityButton: {
    height: sizes.minimumTouchTarget,
    margin: 0,
    width: sizes.minimumTouchTarget,
  },
  row: {
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    overflow: 'hidden',
  },
});
