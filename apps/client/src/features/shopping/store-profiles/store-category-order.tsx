import type { ShoppingCategory } from '@nestra/contracts';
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

import { getSelectedLanguage } from '@/i18n/i18n';
import { radii, sizes, spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import { moveStoreCategory } from './category-order';
import { getCategoryTranslationY, useCategoryOrderDrag } from './use-category-order-drag';

type StoreCategoryOrderProps = {
  readonly categories: readonly ShoppingCategory[];
  readonly isDisabled: boolean;
  readonly onReorder: (categoryIds: readonly string[]) => void;
};

const webDragHandleStyle = {
  cursor: 'pointer',
  touchAction: 'none',
  userSelect: 'none',
} as const;
const dragHandleInteractionStyle = Platform.select<ViewStyle>({ web: webDragHandleStyle });

export function StoreCategoryOrder({ categories, isDisabled, onReorder }: StoreCategoryOrderProps) {
  const { t } = useTranslation('settings');
  const theme = useNestraTheme();
  const { height } = useWindowDimensions();
  const language = getSelectedLanguage();
  const categoryIds = useMemo(() => categories.map(({ id }) => id), [categories]);
  const drag = useCategoryOrderDrag(categoryIds, isDisabled, onReorder);

  function moveCategory(fromIndex: number, toIndex: number) {
    if (isDisabled || drag.preview !== null) {
      return;
    }

    const nextOrder = moveStoreCategory(categoryIds, fromIndex, toIndex);
    if (nextOrder !== categoryIds) {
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
      {categories.map((category, index) => {
        const label = category.labels?.[language] ?? category.name ?? '';

        return (
          <StoreCategoryRow
            categoryId={category.id}
            index={index}
            isDisabled={isDisabled}
            isDragging={drag.preview?.fromIndex === index}
            key={category.id}
            label={label}
            moveCategory={moveCategory}
            onCancelDrag={drag.cancel}
            onDrag={drag.move}
            onDragStart={drag.begin}
            onDrop={drag.drop}
            recordBounds={drag.recordBounds}
            translationY={getCategoryTranslationY(drag.preview, index)}
            canMoveUp={index > 0 && drag.preview === null}
            canMoveDown={index < categories.length - 1 && drag.preview === null}
            moveDownLabel={t('storeProfiles.moveDown', {
              category: label,
            })}
            moveUpLabel={t('storeProfiles.moveUp', {
              category: label,
            })}
          />
        );
      })}
    </ScrollView>
  );
}

type StoreCategoryRowProps = {
  readonly categoryId: string;
  readonly label: string;
  readonly index: number;
  readonly isDisabled: boolean;
  readonly isDragging: boolean;
  readonly translationY: number;
  readonly canMoveUp: boolean;
  readonly canMoveDown: boolean;
  readonly moveDownLabel: string;
  readonly moveUpLabel: string;
  readonly moveCategory: (fromIndex: number, toIndex: number) => void;
  readonly onDragStart: (fromIndex: number) => void;
  readonly onDrag: (deltaY: number) => void;
  readonly onDrop: () => void;
  readonly onCancelDrag: () => void;
  readonly recordBounds: (id: string, bounds: LayoutRectangle) => void;
};

function StoreCategoryRow({
  categoryId,
  label,
  index,
  isDisabled,
  isDragging,
  translationY,
  canMoveUp,
  canMoveDown,
  moveDownLabel,
  moveUpLabel,
  moveCategory,
  onDragStart,
  onDrag,
  onDrop,
  onCancelDrag,
  recordBounds,
}: StoreCategoryRowProps) {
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
      onLayout={({ nativeEvent }) => recordBounds(categoryId, nativeEvent.layout)}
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
      <Text style={styles.label} variant="bodyLarge">
        {label}
      </Text>
      <IconButton
        accessibilityLabel={moveUpLabel}
        disabled={isDisabled || !canMoveUp}
        icon="arrow-up"
        onPress={() => moveCategory(index, index - 1)}
        style={styles.moveButton}
      />
      <IconButton
        accessibilityLabel={moveDownLabel}
        disabled={isDisabled || !canMoveDown}
        icon="arrow-down"
        onPress={() => moveCategory(index, index + 1)}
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
    minHeight: sizes.minimumTouchTarget,
    paddingRight: spacing.xs,
  },
});
