import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { spacing } from '@/theme/tokens';

import { Loader, type LoaderSize } from './loader';

type PageLoaderProps = {
  readonly accessibilityLabel: string;
  readonly size?: LoaderSize;
  readonly style?: StyleProp<ViewStyle>;
};

/** Centers the Nestra mark in the remaining page content area below headers and chrome. */
export function PageLoader({ accessibilityLabel, size, style }: PageLoaderProps) {
  return (
    <View style={[styles.container, style]}>
      <Loader {...(size === undefined ? {} : { size })} accessibilityLabel={accessibilityLabel} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    flexGrow: 1,
    justifyContent: 'center',
    minHeight: 280,
    paddingVertical: spacing.xl,
    width: '100%',
  },
});
