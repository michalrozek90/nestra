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
import type { ShoppingListInteractionMode } from '../shopping-list-interaction-mode';
import {
  shouldCaptureShoppingListItemRemoveSwipe,
  shouldRemoveShoppingListItemFromSwipe,
} from '../shopping-product-swipe';

type ShoppingProductRowProps = {
  readonly item: ShoppingListItem;
  readonly interactionMode: ShoppingListInteractionMode;
  readonly isBusy: boolean;
  readonly decreaseLabel: string;
  readonly increaseLabel: string;
  readonly editLabel: string;
  readonly quantityLabel: string;
  readonly removeLabel: string;
  readonly onDecrease: () => void;
  readonly onIncrease: () => void;
  readonly onEdit: () => void;
  readonly onRemove: () => void;
};

export function ShoppingProductRow({
  item,
  interactionMode,
  isBusy,
  decreaseLabel,
  increaseLabel,
  editLabel,
  quantityLabel,
  removeLabel,
  onDecrease,
  onIncrease,
  onEdit,
  onRemove,
}: ShoppingProductRowProps) {
  const theme = useNestraTheme();
  const { fontScale, width: windowWidthPx } = useWindowDimensions();
  const translateXPx = useRef(new Animated.Value(0)).current;
  const isBusyRef = useRef(isBusy);
  const onRemoveRef = useRef(onRemove);
  const isEditMode = interactionMode === 'edit';
  isBusyRef.current = isBusy;
  onRemoveRef.current = onRemove;

  function resetSwipePosition() {
    Animated.spring(translateXPx, {
      toValue: 0,
      useNativeDriver: true,
    }).start();
  }

  function completeSwipeRemoval() {
    Animated.timing(translateXPx, {
      duration: 220,
      toValue: windowWidthPx,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (!finished) {
        translateXPx.setValue(0);
        return;
      }

      onRemoveRef.current();
    });
  }

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_event, gestureState) =>
        !isBusyRef.current &&
        shouldCaptureShoppingListItemRemoveSwipe(gestureState.dx, gestureState.dy),
      onPanResponderMove: (_event, gestureState) => {
        translateXPx.setValue(Math.max(0, gestureState.dx));
      },
      onPanResponderRelease: (_event, gestureState) => {
        if (shouldRemoveShoppingListItemFromSwipe(gestureState.dx)) {
          completeSwipeRemoval();
          return;
        }

        resetSwipePosition();
      },
      onPanResponderTerminate: () => {
        resetSwipePosition();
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
        style={[styles.swipeAction, { backgroundColor: theme.colors.errorContainer }]}
      >
        <Ionicons color={theme.colors.error} name="trash-outline" size={28} />
      </View>
      <Animated.View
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
        <View style={styles.swipeContent} {...panResponder.panHandlers}>
          {isEditMode ? (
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
          ) : (
            <View accessibilityRole="text" style={styles.nameButton}>
              <Text
                adjustsFontSizeToFit={false}
                ellipsizeMode="tail"
                numberOfLines={1}
                style={[styles.name, { color: theme.colors.onSurface }]}
              >
                {item.name}
              </Text>
            </View>
          )}
          {isEditMode ? (
            <>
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
            </>
          ) : (
            <Text
              accessibilityLabel={quantityLabel}
              adjustsFontSizeToFit={false}
              style={[styles.quantity, styles.shoppingQuantity, { color: theme.colors.onSurface }]}
            >
              {item.quantity}
            </Text>
          )}
        </View>
        <IconButton
          accessibilityLabel={removeLabel}
          disabled={isBusy}
          icon="delete-outline"
          iconColor={theme.colors.error}
          onPress={onRemove}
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
  shoppingQuantity: {
    marginLeft: 'auto',
    marginRight: spacing.xs,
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
  swipeContent: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    minWidth: 0,
  },
});
