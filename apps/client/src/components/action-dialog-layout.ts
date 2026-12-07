import { spacing } from '../theme/tokens';

const DIALOG_MAX_WIDTH_PX = 560;

export const actionDialogLayout = {
  horizontalMarginPx: {
    compact: spacing.lg,
    regular: spacing.xl,
  },
  // The shell stays mounted while Paper's modal returns null. box-none keeps
  // that full-screen view from capturing touches meant for the screen below.
  overlayPointerEvents: 'box-none',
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

type ActionDialogKeyboardAvoidanceInput = {
  readonly keyboardHeightPx: number;
  readonly platform: string;
  readonly safeAreaBottomPx: number;
};

export type ActionDialogKeyboardAvoidance = {
  readonly behavior: 'height' | undefined;
  readonly keyboardOverlapPx: number;
  readonly bottomInsetPx: number;
  readonly bottomMarginPx: number;
};

// Paper centers the dialog in an absolutely positioned modal. iOS
// KeyboardAvoidingView `padding` does not move that modal, so the dialog
// itself takes a bottom margin and a shorter max height. Android `height`
// shrinks the avoiding view, which the absolute modal does follow.
export function getActionDialogKeyboardAvoidance({
  keyboardHeightPx,
  platform,
  safeAreaBottomPx,
}: ActionDialogKeyboardAvoidanceInput): ActionDialogKeyboardAvoidance {
  const behavior = platform === 'android' ? 'height' : undefined;
  const keyboardOverlapPx =
    platform === 'ios' ? Math.max(0, keyboardHeightPx - safeAreaBottomPx) : 0;

  return {
    behavior,
    keyboardOverlapPx,
    bottomInsetPx: safeAreaBottomPx + keyboardOverlapPx,
    bottomMarginPx: actionDialogLayout.verticalMarginPx + keyboardOverlapPx,
  };
}
