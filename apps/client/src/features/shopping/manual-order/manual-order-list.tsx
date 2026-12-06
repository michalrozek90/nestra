import type { ShoppingListItem } from '@nestra/contracts';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type LayoutRectangle,
  type ViewStyle,
} from 'react-native';
import { Icon, IconButton, Text } from 'react-native-paper';

import { radii, sizes, spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import { moveStoreCategory } from '../store-profiles/category-order';
import {
  getCategoryTranslationY,
  useCategoryOrderDrag,
} from '../store-profiles/use-category-order-drag';

type ManualOrderListProps = {
  readonly items: readonly ShoppingListItem[];
  readonly isDisabled: boolean;
  readonly onReorder: (itemIds: readonly string[]) => void;
};

const webDragHandleStyle = {
  cursor: 'pointer',
  touchAction: 'none',
  userSelect: 'none',
} as const;
const dragHandleInteractionStyle = Platform.select<ViewStyle>({ web: webDragHandleStyle });

export function ManualOrderList({ items, isDisabled, onReorder }: ManualOrderListProps) {
  const { t } = useTranslation('shoppingOrder');
  const theme = useNestraTheme();
  const { height } = useWindowDimensions();
  const itemIds = useMemo(() => items.map((item) => item.id), [items]);
  const drag = useCategoryOrderDrag(itemIds, isDisabled, onReorder);

  function moveItem(fromIndex: number, toIndex: number) {
    if (isDisabled || drag.preview !== null) {
      return;
    }

    const nextOrder = moveStoreCategory(itemIds, fromIndex, toIndex);
    if (nextOrder !== itemIds) {
      onReorder(nextOrder);
    }
  }

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled
      onContentSizeChange={drag.onContentSizeChange}
      onLayout={({ nativeEvent }) => drag.onViewportLayout(nativeEvent.layout.height)}
      onScroll={({ nativeEvent }) => drag.onScroll(nativeEvent.contentOffset.y)}
      ref={drag.scrollView}
      scrollEnabled={drag.preview === null}
      scrollEventThrottle={16}
      style={[
        styles.order,
        { borderColor: theme.colors.outlineVariant, maxHeight: Math.max(192, height * 0.53) },
      ]}
    >
      {items.map((item, index) => (
        <ManualOrderRow
          canMoveDown={index < items.length - 1 && drag.preview === null}
          canMoveUp={index > 0 && drag.preview === null}
          index={index}
          isDisabled={isDisabled}
          isDragging={drag.preview?.fromIndex === index}
          item={item}
          key={item.id}
          moveDownLabel={t('moveDown', { name: item.name })}
          moveItem={moveItem}
          moveUpLabel={t('moveUp', { name: item.name })}
          onCancelDrag={drag.cancel}
          onDrag={drag.move}
          onDragStart={drag.begin}
          onDrop={drag.drop}
          recordBounds={drag.recordBounds}
          translationY={getCategoryTranslationY(drag.preview, index)}
        />
      ))}
    </ScrollView>
  );
}

type ManualOrderRowProps = {
  readonly item: ShoppingListItem;
  readonly index: number;
  readonly isDisabled: boolean;
  readonly isDragging: boolean;
  readonly translationY: number;
  readonly canMoveUp: boolean;
  readonly canMoveDown: boolean;
  readonly moveDownLabel: string;
  readonly moveUpLabel: string;
  readonly moveItem: (fromIndex: number, toIndex: number) => void;
  readonly onDragStart: (fromIndex: number) => void;
  readonly onDrag: (deltaY: number) => void;
  readonly onDrop: () => void;
  readonly onCancelDrag: () => void;
  readonly recordBounds: (id: string, bounds: LayoutRectangle) => void;
};

function ManualOrderRow({
  item,
  index,
  isDisabled,
  isDragging,
  translationY,
  canMoveUp,
  canMoveDown,
  moveDownLabel,
  moveUpLabel,
  moveItem,
  onDragStart,
  onDrag,
  onDrop,
  onCancelDrag,
  recordBounds,
}: ManualOrderRowProps) {
  const theme = useNestraTheme();
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => !isDisabled,
        onPanResponderGrant: () => onDragStart(index),
        onPanResponderMove: (_event, gesture) => onDrag(gesture.dy),
        onPanResponderRelease: onDrop,
        onPanResponderTerminationRequest: () => false,
        onPanResponderTerminate: onCancelDrag,
      }),
    [index, isDisabled, onCancelDrag, onDrag, onDragStart, onDrop],
  );

  return (
    <View
      onLayout={({ nativeEvent }) => recordBounds(item.id, nativeEvent.layout)}
      style={[
        styles.row,
        {
          backgroundColor: isDragging ? theme.colors.primaryContainer : theme.colors.surface,
          borderColor: theme.colors.outlineVariant,
          transform: [{ translateY: translationY }],
        },
        isDragging && styles.draggingRow,
      ]}
    >
      <View
        {...responder.panHandlers}
        accessible={false}
        style={[styles.handle, dragHandleInteractionStyle]}
      >
        <Icon color={theme.colors.onSurfaceVariant} size={24} source="drag" />
      </View>
      <Text ellipsizeMode="tail" numberOfLines={1} style={styles.label} variant="bodyLarge">
        {item.name}
      </Text>
      <Text style={{ color: theme.colors.onSurfaceVariant }}>{item.quantity}</Text>
      <IconButton
        accessibilityLabel={moveUpLabel}
        disabled={isDisabled || !canMoveUp}
        icon="arrow-up"
        onPress={() => moveItem(index, index - 1)}
        style={styles.moveButton}
      />
      <IconButton
        accessibilityLabel={moveDownLabel}
        disabled={isDisabled || !canMoveDown}
        icon="arrow-down"
        onPress={() => moveItem(index, index + 1)}
        style={styles.moveButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  draggingRow: { elevation: 3, zIndex: 1 },
  handle: {
    alignItems: 'center',
    alignSelf: 'stretch',
    justifyContent: 'center',
    minWidth: sizes.minimumTouchTarget,
  },
  label: { flex: 1, paddingVertical: spacing.sm },
  moveButton: { height: sizes.minimumTouchTarget, margin: 0, width: sizes.minimumTouchTarget },
  order: { borderRadius: radii.md, borderWidth: StyleSheet.hairlineWidth },
  row: {
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: spacing.sm,
    minHeight: sizes.minimumTouchTarget,
    paddingRight: spacing.xs,
  },
});
