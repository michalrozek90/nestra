import { describe, expect, it } from 'vitest';

import {
  actionDialogLayout,
  getActionDialogKeyboardBehavior,
  getActionDialogMeasurements,
} from './action-dialog-layout';

describe('ActionDialog layout', () => {
  it('keeps two actions in one spaced row', () => {
    expect(actionDialogLayout.sideBySideActions).toEqual({
      flexDirection: 'row',
      flexWrap: 'nowrap',
      gapPx: 8,
    });
  });

  it('fits a compact dialog inside a narrow viewport', () => {
    expect(
      getActionDialogMeasurements({
        availableHeightPx: 600,
        isCompact: true,
        safeAreaBottomPx: 0,
        safeAreaLeftPx: 0,
        safeAreaRightPx: 0,
        safeAreaTopPx: 0,
        windowWidthPx: 320,
      }),
    ).toEqual({
      dialogMaxHeightPx: 568,
      dialogWidthPx: 288,
      horizontalMarginPx: 16,
    });
  });

  it('shrinks scrollable content when the keyboard reduces the available height', () => {
    const measurements = getActionDialogMeasurements({
      availableHeightPx: 280,
      isCompact: true,
      safeAreaBottomPx: 24,
      safeAreaLeftPx: 0,
      safeAreaRightPx: 0,
      safeAreaTopPx: 24,
      windowWidthPx: 360,
    });

    expect(measurements.dialogMaxHeightPx).toBe(200);
  });

  it('selects native keyboard avoidance without changing web layout', () => {
    expect(getActionDialogKeyboardBehavior('android')).toBe('height');
    expect(getActionDialogKeyboardBehavior('ios')).toBe('padding');
    expect(getActionDialogKeyboardBehavior('web')).toBeUndefined();
  });
});
