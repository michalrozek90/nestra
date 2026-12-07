import { describe, expect, it } from 'vitest';

import {
  actionDialogLayout,
  getActionDialogKeyboardAvoidance,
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

  it('lets touches pass through the closed dialog overlay', () => {
    expect(actionDialogLayout.overlayPointerEvents).toBe('box-none');
  });

  it('selects android height avoidance and leaves web layout unchanged', () => {
    expect(
      getActionDialogKeyboardAvoidance({
        keyboardHeightPx: 300,
        platform: 'android',
        safeAreaBottomPx: 24,
      }),
    ).toEqual({
      behavior: 'height',
      keyboardOverlapPx: 0,
      bottomInsetPx: 24,
      bottomMarginPx: 16,
    });
    expect(
      getActionDialogKeyboardAvoidance({
        keyboardHeightPx: 300,
        platform: 'web',
        safeAreaBottomPx: 0,
      }).behavior,
    ).toBeUndefined();
  });

  it('shifts iOS dialog actions above the keyboard instead of using padding', () => {
    const safeAreaBottomPx = 34;
    const keyboardHeightPx = 336;
    const avoidance = getActionDialogKeyboardAvoidance({
      keyboardHeightPx,
      platform: 'ios',
      safeAreaBottomPx,
    });
    const measurements = getActionDialogMeasurements({
      availableHeightPx: 844,
      isCompact: true,
      safeAreaBottomPx: avoidance.bottomInsetPx,
      safeAreaLeftPx: 0,
      safeAreaRightPx: 0,
      safeAreaTopPx: 47,
      windowWidthPx: 390,
    });

    expect(avoidance.behavior).toBeUndefined();
    expect(avoidance.keyboardOverlapPx).toBe(302);
    expect(avoidance.bottomMarginPx).toBe(318);
    expect(measurements.dialogMaxHeightPx).toBe(429);

    const wrapperHeightPx = 844 - 47 - safeAreaBottomPx;
    const visualBottomPx =
      (wrapperHeightPx +
        measurements.dialogMaxHeightPx +
        actionDialogLayout.verticalMarginPx -
        avoidance.bottomMarginPx) /
      2;
    expect(visualBottomPx).toBeLessThanOrEqual(wrapperHeightPx - avoidance.keyboardOverlapPx);
  });

  it('does not move an iOS dialog when the keyboard stays inside the safe area', () => {
    expect(
      getActionDialogKeyboardAvoidance({
        keyboardHeightPx: 20,
        platform: 'ios',
        safeAreaBottomPx: 34,
      }),
    ).toMatchObject({
      keyboardOverlapPx: 0,
      bottomInsetPx: 34,
      bottomMarginPx: 16,
    });
  });
});
