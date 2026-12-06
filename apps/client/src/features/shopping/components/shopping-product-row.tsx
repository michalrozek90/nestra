import { Ionicons } from '@expo/vector-icons';
import type { ShoppingListItem } from '@nestra/contracts';
import { useRef } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { IconButton, Text } from 'react-native-paper';

import { sizes, spacing, typography } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';
import {
  getShoppingProductRowHeightPx,
  nextShoppingListQuantity,
} from '../shopping-product-row-model';
import {
  shouldCaptureShoppingPurchaseSwipe,
  shouldPurchaseFromSwipe,
} from '../shopping-product-swipe';

type ShoppingProductRowProps = {
  readonly item: ShoppingListItem;
  readonly isBusy: boolean;
  readonly decreaseLabel: string;
  readonly increaseLabel: string;
  readonly editLabel: string;
  readonly purchaseLabel: string;
  readonly quantityLabel: string;
  readonly onDecrease: () => void;
  readonly onIncrease: () => void;
  readonly onEdit: () => void;
  readonly onPurchase: () => void;
};

export function ShoppingProductRow({
  item,
  isBusy,
  decreaseLabel,
  increaseLabel,
  editLabel,
  purchaseLabel,
  quantityLabel,
  onDecrease,
  onIncrease,
  onEdit,
  onPurchase,
}: ShoppingProductRowProps) {
  const theme = useNestraTheme();
  const { fontScale } = useWindowDimensions();
  const translateXPx = useRef(new Animated.Value(0)).current;
  const isBusyRef = useRef(isBusy);
  const onPurchaseRef = useRef(onPurchase);
  isBusyRef.current = isBusy;
  onPurchaseRef.current = onPurchase;
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gestureState) =>
        !isBusyRef.current && shouldCaptureShoppingPurchaseSwipe(gestureState.dx, gestureState.dy),
      onPanResponderMove: (_event, gestureState) => {
        translateXPx.setValue(Math.max(0, gestureState.dx));
      },
      onPanResponderRelease: (_event, gestureState) => {
        if (shouldPurchaseFromSwipe(gestureState.dx)) {
          translateXPx.setValue(0);
          onPurchaseRef.current();
          return;
        }

        Animated.spring(translateXPx, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(translateXPx, {
          toValue: 0,
          useNativeDriver: true,
        }).start();
      },
    }),
  ).current;
  const canDecrement = nextShoppingListQuantity(item.quantity, 'decrement') !== null;
  const canIncrement = nextShoppingListQuantity(item.quantity, 'increment') !== null;
  const rowHeightPx = getShoppingProductRowHeightPx(fontScale);

  return (
    <View style={[styles.swipeContainer, { height: rowHeightPx }]}>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.swipeAction, { backgroundColor: theme.colors.primaryContainer }]}
      >
        <Ionicons color={theme.colors.onPrimaryContainer} name="checkmark" size={28} />
      </View>
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.row,
          {
            backgroundColor: theme.colors.surface,
            borderBottomColor: theme.colors.outlineVariant,
            height: rowHeightPx,
            transform: [{ translateX: translateXPx }],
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
        <IconButton
          accessibilityLabel={purchaseLabel}
          disabled={isBusy}
          icon="check"
          onPress={onPurchase}
          size={22}
          style={styles.quantityButton}
        />
      </Animated.View>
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
    width: '100%',
  },
  swipeAction: {
    alignItems: 'flex-start',
    bottom: 0,
    justifyContent: 'center',
    left: 0,
    paddingLeft: spacing.xl,
    position: 'absolute',
    right: 0,
    top: 0,
  },
  swipeContainer: {
    overflow: 'hidden',
  },
});
