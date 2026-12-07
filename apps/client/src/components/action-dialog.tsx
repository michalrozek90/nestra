import { Children, useState, type PropsWithChildren, type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
} from 'react-native';
import { Dialog, Portal, Text } from 'react-native-paper';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getResponsiveLayout } from '@/theme/breakpoints';
import { spacing } from '@/theme/tokens';

import {
  actionDialogLayout,
  getActionDialogKeyboardBehavior,
  getActionDialogMeasurements,
} from './action-dialog-layout';

type ActionLayout = 'natural' | 'side-by-side';

type ActionDialogProps = PropsWithChildren<{
  readonly description: string;
  readonly descriptionAccessory?: ReactNode;
  readonly dismissable?: boolean;
  readonly actionLayout?: ActionLayout;
  readonly onDismiss?: () => void;
  readonly title: string;
  readonly visible: boolean;
}>;

export function ActionDialog({
  children,
  description,
  descriptionAccessory,
  dismissable = true,
  actionLayout = 'natural',
  onDismiss,
  title,
  visible,
}: ActionDialogProps) {
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const safeAreaInsets = useSafeAreaInsets();
  const [availableHeightPx, setAvailableHeightPx] = useState(windowHeight);
  const { dialogMaxHeightPx, dialogWidthPx, horizontalMarginPx } = getActionDialogMeasurements({
    availableHeightPx,
    isCompact: getResponsiveLayout(windowWidth) === 'compact',
    safeAreaBottomPx: safeAreaInsets.bottom,
    safeAreaLeftPx: safeAreaInsets.left,
    safeAreaRightPx: safeAreaInsets.right,
    safeAreaTopPx: safeAreaInsets.top,
    windowWidthPx: windowWidth,
  });
  const isSideBySide = actionLayout === 'side-by-side';

  function handleAvailableLayout(event: LayoutChangeEvent): void {
    const nextAvailableHeightPx = event.nativeEvent.layout.height;
    setAvailableHeightPx((currentHeightPx) =>
      currentHeightPx === nextAvailableHeightPx ? currentHeightPx : nextAvailableHeightPx,
    );
  }

  return (
    <Portal>
      <KeyboardAvoidingView
        behavior={getActionDialogKeyboardBehavior(Platform.OS)}
        onLayout={handleAvailableLayout}
        style={styles.keyboardAvoidingView}
      >
        <Dialog
          dismissable={dismissable}
          {...(onDismiss ? { onDismiss } : {})}
          style={[
            styles.dialog,
            {
              marginHorizontal: horizontalMarginPx,
              maxHeight: dialogMaxHeightPx,
              width: dialogWidthPx,
            },
          ]}
          visible={visible}
        >
          <Dialog.Title>{title}</Dialog.Title>
          <Dialog.Content style={styles.scrollableContent}>
            <ScrollView
              contentContainerStyle={styles.content}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
            >
              <Text>{description}</Text>
              {descriptionAccessory}
            </ScrollView>
          </Dialog.Content>
          <View style={[styles.actions, isSideBySide ? styles.sideBySideActions : null]}>
            {isSideBySide
              ? Children.map(children, (child) => (
                  <View style={styles.sideBySideAction}>{child}</View>
                ))
              : children}
          </View>
        </Dialog>
      </KeyboardAvoidingView>
    </Portal>
  );
}

const styles = StyleSheet.create({
  actions: {
    alignItems: 'center',
    columnGap: spacing.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    paddingBottom: spacing.xl,
    paddingHorizontal: spacing.xl,
    rowGap: spacing.sm,
  },
  content: {
    gap: spacing.md,
  },
  dialog: {
    alignSelf: 'center',
    marginVertical: actionDialogLayout.verticalMarginPx,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollableContent: {
    flexShrink: 1,
  },
  sideBySideAction: {
    flex: 1,
    minWidth: 0,
  },
  sideBySideActions: {
    columnGap: actionDialogLayout.sideBySideActions.gapPx,
    flexDirection: actionDialogLayout.sideBySideActions.flexDirection,
    flexWrap: actionDialogLayout.sideBySideActions.flexWrap,
  },
});
