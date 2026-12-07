import { StyleSheet } from 'react-native';

import { PageLoader } from '@/components/page-loader';
import { Screen } from '@/components/screen';

const LOADER_SIZE_PX = 88;

type LoadingScreenProps = {
  readonly accessibilityLabel: string;
};

export function LoadingScreen({ accessibilityLabel }: LoadingScreenProps) {
  return (
    <Screen contentStyle={styles.content} isScrollable={false}>
      <PageLoader
        accessibilityLabel={accessibilityLabel}
        size={LOADER_SIZE_PX}
        style={styles.loader}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  loader: {
    flex: 1,
    minHeight: undefined,
  },
});
