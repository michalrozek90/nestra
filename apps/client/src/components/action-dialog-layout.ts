import { spacing } from '../theme/tokens';

const DIALOG_MAX_WIDTH_PX = 560;

export const actionDialogLayout = {
  horizontalMarginPx: {
    compact: spacing.lg,
    regular: spacing.xl,
  },
  sideBySideActions: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gapPx: spacing.sm,
  },
  verticalMarginPx: spacing.lg,
} as const;

type ActionDialogMeasurementsInput = {
  readonly availableHeightPx: number;
  readonly isCompact: boolean;
  readonly safeAreaBottomPx: number;
  readonly safeAreaLeftPx: number;
  readonly safeAreaRightPx: number;
  readonly safeAreaTopPx: number;
  readonly windowWidthPx: number;
};

export function getActionDialogMeasurements({
  availableHeightPx,
  isCompact,
  safeAreaBottomPx,
  safeAreaLeftPx,
  safeAreaRightPx,
  safeAreaTopPx,
  windowWidthPx,
}: ActionDialogMeasurementsInput): {
  readonly dialogMaxHeightPx: number;
  readonly dialogWidthPx: number;
  readonly horizontalMarginPx: number;
} {
  const responsiveMarginPx = isCompact
    ? actionDialogLayout.horizontalMarginPx.compact
    : actionDialogLayout.horizontalMarginPx.regular;
  const horizontalMarginPx = Math.max(safeAreaLeftPx, safeAreaRightPx, responsiveMarginPx);

  return {
    dialogMaxHeightPx: Math.max(
      0,
      availableHeightPx -
        safeAreaTopPx -
        safeAreaBottomPx -
        actionDialogLayout.verticalMarginPx * 2,
    ),
    dialogWidthPx: Math.min(
      DIALOG_MAX_WIDTH_PX,
      Math.max(0, windowWidthPx - horizontalMarginPx * 2),
    ),
    horizontalMarginPx,
  };
}

export function getActionDialogKeyboardBehavior(
  platform: string,
): 'height' | 'padding' | undefined {
  if (platform === 'android') {
    return 'height';
  }

  if (platform === 'ios') {
    return 'padding';
  }

  return undefined;
}
