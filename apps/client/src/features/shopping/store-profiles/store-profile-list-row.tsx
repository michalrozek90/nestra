import { Pressable, StyleSheet, View } from 'react-native';
import { IconButton, Surface, Text } from 'react-native-paper';

import { radii, sizes, spacing, typography } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import { storeProfileListRowAccessibilityLabels } from './store-profile-list-row-accessibility';

type StoreProfileListRowProps = {
  readonly defaultDescription?: string | undefined;
  readonly deleteLabel: string;
  readonly isDisabled: boolean;
  readonly isSelected: boolean;
  readonly name: string;
  readonly onDelete: () => void;
  readonly onRename: () => void;
  readonly onSelect: () => void;
  readonly openedProfileHint: string;
  readonly renameLabel: string;
};

export function StoreProfileListRow({
  defaultDescription,
  deleteLabel,
  isDisabled,
  isSelected,
  name,
  onDelete,
  onRename,
  onSelect,
  openedProfileHint,
  renameLabel,
}: StoreProfileListRowProps) {
  const theme = useNestraTheme();
  const accessibility = storeProfileListRowAccessibilityLabels({
    deleteLabel,
    profileName: name,
    renameLabel,
  });

  return (
    <Surface
      elevation={0}
      style={[
        styles.surface,
        {
          backgroundColor: theme.colors.surface,
          borderColor: isSelected ? theme.colors.primary : theme.colors.outlineVariant,
          borderWidth: 2,
          opacity: isDisabled ? 0.6 : 1,
        },
      ]}
    >
      <View style={styles.row}>
        <Pressable
          accessibilityHint={isSelected ? openedProfileHint : undefined}
          accessibilityRole="button"
          accessibilityState={{ disabled: isDisabled, selected: isSelected }}
          disabled={isDisabled}
          onPress={onSelect}
          style={styles.selectArea}
        >
          <View style={styles.copy}>
            <Text style={styles.title}>{name}</Text>
            {defaultDescription ? (
              <Text style={[styles.description, { color: theme.colors.onSurfaceVariant }]}>
                {defaultDescription}
              </Text>
            ) : null}
          </View>
        </Pressable>
        <IconButton
          accessibilityLabel={accessibility.rename}
          disabled={isDisabled}
          icon="pencil"
          onPress={onRename}
          style={styles.actionButton}
        />
        <IconButton
          accessibilityLabel={accessibility.delete}
          disabled={isDisabled}
          icon="delete"
          onPress={onDelete}
          style={styles.actionButton}
        />
      </View>
    </Surface>
  );
}

const styles = StyleSheet.create({
  actionButton: {
    height: sizes.minimumTouchTarget,
    margin: 0,
    width: sizes.minimumTouchTarget,
  },
  copy: {
    flex: 1,
    gap: spacing.xs,
    justifyContent: 'center',
    minHeight: sizes.minimumTouchTarget,
    minWidth: 0,
  },
  description: {
    ...typography.supporting,
  },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    overflow: 'hidden',
  },
  selectArea: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  surface: {
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  title: {
    ...typography.settingsTitle,
  },
});
