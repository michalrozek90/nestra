import { StyleSheet, View } from 'react-native';
import { SegmentedButtons, Text } from 'react-native-paper';

import { spacing, typography } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import type { ShoppingListInteractionMode } from '../shopping-list-interaction-mode';

type ShoppingListModeToggleProps = {
  readonly mode: ShoppingListInteractionMode;
  readonly onModeChange: (mode: ShoppingListInteractionMode) => void;
  readonly shoppingLabel: string;
  readonly editLabel: string;
  readonly hint: string;
};

export function ShoppingListModeToggle({
  mode,
  onModeChange,
  shoppingLabel,
  editLabel,
  hint,
}: ShoppingListModeToggleProps) {
  const theme = useNestraTheme();

  return (
    <View style={styles.block}>
      <SegmentedButtons
        buttons={[
          { value: 'shopping', label: shoppingLabel, icon: 'cart-outline' },
          { value: 'edit', label: editLabel, icon: 'pencil-outline' },
        ]}
        onValueChange={(value) => {
          if (value === 'shopping' || value === 'edit') {
            onModeChange(value);
          }
        }}
        value={mode}
      />
      <Text style={[styles.hint, { color: theme.colors.onSurfaceVariant }]}>{hint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: spacing.xs,
  },
  hint: {
    ...typography.supporting,
  },
});
