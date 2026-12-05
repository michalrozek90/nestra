import { useCallback, useEffect, useRef, useState } from 'react';
import type { LayoutRectangle, ScrollView } from 'react-native';

import { getCategoryDropIndex, moveStoreCategory } from './category-order';

const SCROLL_EDGE_PX = 44;
const SCROLL_STEP_PX = 12;
const SCROLL_INTERVAL_MS = 32;
const DRAG_THRESHOLD_PX = 4;

type CategoryDrag = {
  readonly categoryIds: readonly string[];
  readonly fromIndex: number;
  readonly startCenterY: number;
  readonly startScrollY: number;
  readonly height: number;
  deltaY: number;
};

type CategoryDragPreview = {
  readonly fromIndex: number;
  readonly toIndex: number;
  readonly height: number;
  readonly translationY: number;
};

export function useCategoryOrderDrag(
  categoryIds: readonly string[],
  isDisabled: boolean,
  onReorder: (categoryIds: readonly string[]) => void,
) {
  const scrollView = useRef<ScrollView>(null);
  const viewportHeight = useRef(0);
  const contentHeight = useRef(0);
  const scrollY = useRef(0);
  const rowBounds = useRef(new Map<string, LayoutRectangle>());
  const drag = useRef<CategoryDrag | null>(null);
  const scrollTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const [preview, setPreview] = useState<CategoryDragPreview | null>(null);

  const clearAutoScroll = useCallback(() => {
    if (scrollTimer.current !== null) {
      clearInterval(scrollTimer.current);
      scrollTimer.current = null;
    }
  }, []);

  useEffect(() => clearAutoScroll, [clearAutoScroll]);

  const updatePreview = useCallback(() => {
    const currentDrag = drag.current;
    if (!currentDrag) {
      return;
    }

    const translationY = currentDrag.deltaY + scrollY.current - currentDrag.startScrollY;
    setPreview({
      fromIndex: currentDrag.fromIndex,
      toIndex: getCategoryDropIndex(
        currentDrag.categoryIds,
        rowBounds.current,
        currentDrag.fromIndex,
        currentDrag.startCenterY + translationY,
      ),
      height: currentDrag.height,
      translationY,
    });
  }, []);

  const autoScroll = useCallback(() => {
    const currentDrag = drag.current;
    if (!currentDrag || Math.abs(currentDrag.deltaY) < DRAG_THRESHOLD_PX) {
      return;
    }

    const viewportY = currentDrag.startCenterY + currentDrag.deltaY - currentDrag.startScrollY;
    const edgePx = Math.min(SCROLL_EDGE_PX, viewportHeight.current / 3);
    const step =
      viewportY < edgePx
        ? -SCROLL_STEP_PX
        : viewportY > viewportHeight.current - edgePx
          ? SCROLL_STEP_PX
          : 0;
    const maxScrollY = Math.max(0, contentHeight.current - viewportHeight.current);
    const nextScrollY = Math.max(0, Math.min(maxScrollY, scrollY.current + step));
    if (nextScrollY !== scrollY.current) {
      scrollView.current?.scrollTo({ y: nextScrollY, animated: false });
    }
  }, []);

  const begin = useCallback(
    (fromIndex: number) => {
      const id = categoryIds[fromIndex];
      const bounds = id ? rowBounds.current.get(id) : undefined;
      if (drag.current || isDisabled || !bounds) {
        return;
      }

      drag.current = {
        categoryIds,
        fromIndex,
        startCenterY: bounds.y + bounds.height / 2,
        startScrollY: scrollY.current,
        height: bounds.height,
        deltaY: 0,
      };
      scrollTimer.current = setInterval(autoScroll, SCROLL_INTERVAL_MS);
      updatePreview();
    },
    [autoScroll, categoryIds, isDisabled, updatePreview],
  );

  const move = useCallback(
    (deltaY: number) => {
      if (drag.current) {
        drag.current.deltaY = deltaY;
        updatePreview();
      }
    },
    [updatePreview],
  );

  const cancel = useCallback(() => {
    drag.current = null;
    clearAutoScroll();
    setPreview(null);
  }, [clearAutoScroll]);

  const drop = useCallback(() => {
    const currentDrag = drag.current;
    cancel();
    if (
      !currentDrag ||
      isDisabled ||
      currentDrag.categoryIds.length !== categoryIds.length ||
      categoryIds.some((id, index) => id !== currentDrag.categoryIds[index])
    ) {
      return;
    }

    const centerY =
      currentDrag.startCenterY + currentDrag.deltaY + scrollY.current - currentDrag.startScrollY;
    const toIndex = getCategoryDropIndex(
      categoryIds,
      rowBounds.current,
      currentDrag.fromIndex,
      centerY,
    );
    const nextOrder = moveStoreCategory(categoryIds, currentDrag.fromIndex, toIndex);
    if (nextOrder !== categoryIds) {
      onReorder(nextOrder);
    }
  }, [cancel, categoryIds, isDisabled, onReorder]);

  const recordBounds = useCallback((id: string, layout: LayoutRectangle) => {
    rowBounds.current.set(id, layout);
  }, []);

  return {
    preview,
    scrollView,
    recordBounds,
    begin,
    move,
    drop,
    cancel,
    onContentSizeChange: (_width: number, height: number) => {
      contentHeight.current = height;
    },
    onViewportLayout: (height: number) => {
      viewportHeight.current = height;
    },
    onScroll: (offsetY: number) => {
      scrollY.current = offsetY;
      updatePreview();
    },
  };
}

export function getCategoryTranslationY(
  preview: CategoryDragPreview | null,
  index: number,
): number {
  if (!preview) {
    return 0;
  }
  const { fromIndex, toIndex, height, translationY } = preview;
  if (index === fromIndex) {
    return translationY;
  }
  if (index > fromIndex && index <= toIndex) {
    return -height;
  }
  if (index < fromIndex && index >= toIndex) {
    return height;
  }
  return 0;
}
