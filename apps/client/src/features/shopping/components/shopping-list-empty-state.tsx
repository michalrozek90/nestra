import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import { RadioButton, Text } from 'react-native-paper';

import { ActionDialog } from '@/components/action-dialog';
import { Button } from '@/components/button';
import { EmptyState } from '@/components/empty-state';
import { Loader } from '@/components/loader';
import { spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';
import {
  useApplyShoppingListPresetMutation,
  useShoppingPresetSummariesQuery,
} from '../api/use-shopping-list-queries';
import { getShoppingListErrorTranslationKey } from '../shopping-list-error';

type ShoppingListEmptyStateProps = {
  readonly isCompleted: boolean;
  readonly listId: string;
  readonly listName: string;
  readonly onAddProduct: () => void;
};

export function ShoppingListEmptyState({
  isCompleted,
  listId,
  listName,
  onAddProduct,
}: ShoppingListEmptyStateProps) {
  const { t } = useTranslation('shopping');
  const theme = useNestraTheme();
  const [isPresetDialogOpen, setIsPresetDialogOpen] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const presetsQuery = useShoppingPresetSummariesQuery(isPresetDialogOpen);
  const applyPresetMutation = useApplyShoppingListPresetMutation();

  function closePresetDialog(): void {
    if (applyPresetMutation.isPending) {
      return;
    }

    setIsPresetDialogOpen(false);
    setSelectedPresetId(null);
  }

  function applySelectedPreset(): void {
    if (selectedPresetId === null) {
      return;
    }

    applyPresetMutation.mutate(
      { listId, presetId: selectedPresetId },
      {
        onSuccess: () => {
          setIsPresetDialogOpen(false);
          setSelectedPresetId(null);
        },
      },
    );
  }

  const presetErrorMessage =
    presetsQuery.isError || applyPresetMutation.isError
      ? t(
          getShoppingListErrorTranslationKey(
            applyPresetMutation.isError ? applyPresetMutation.error : presetsQuery.error,
          ),
        )
      : null;

  return (
    <>
      <EmptyState
        actions={
          <View style={styles.actions}>
            <Button label={t('emptyListAddProduct')} onPress={onAddProduct} />
            <Button
              label={t('emptyListApplyPreset')}
              onPress={() => {
                applyPresetMutation.reset();
                setSelectedPresetId(null);
                setIsPresetDialogOpen(true);
              }}
              variant="secondary"
            />
          </View>
        }
        description={isCompleted ? t('completedListDescription') : t('emptyListDescription')}
        title={isCompleted ? t('completedListTitle') : t('emptyListTitle')}
      />
      <ActionDialog
        actionLayout="side-by-side"
        description={t('presetDialogDescription', { listName })}
        descriptionAccessory={
          <View style={styles.presetContent}>
            {presetsQuery.isPending ? (
              <Loader accessibilityLabel={t('presetDialogLoading')} />
            ) : presetsQuery.data?.length === 0 ? (
              <Text style={{ color: theme.colors.onSurfaceVariant }}>{t('presetDialogEmpty')}</Text>
            ) : (
              <ScrollView style={styles.presetList}>
                <RadioButton.Group
                  onValueChange={setSelectedPresetId}
                  value={selectedPresetId ?? ''}
                >
                  {(presetsQuery.data ?? []).map((preset) => (
                    <RadioButton.Item
                      disabled={applyPresetMutation.isPending}
                      key={preset.id}
                      label={t('presetDialogOption', {
                        name: preset.name,
                        count: preset.entryCount,
                      })}
                      value={preset.id}
                    />
                  ))}
                </RadioButton.Group>
              </ScrollView>
            )}
            {presetErrorMessage === null ? null : (
              <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
                {presetErrorMessage}
              </Text>
            )}
          </View>
        }
        dismissable={!applyPresetMutation.isPending}
        onDismiss={closePresetDialog}
        title={t('presetDialogTitle')}
        visible={isPresetDialogOpen}
      >
        <Button
          isCompact
          isDisabled={applyPresetMutation.isPending}
          label={t('cancel')}
          onPress={closePresetDialog}
          variant="secondary"
        />
        <Button
          isCompact
          isDisabled={selectedPresetId === null}
          isLoading={applyPresetMutation.isPending}
          label={t('presetDialogApply')}
          onPress={applySelectedPreset}
        />
      </ActionDialog>
    </>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    justifyContent: 'center',
  },
  presetContent: {
    gap: spacing.sm,
  },
  presetList: {
    maxHeight: 320,
  },
});
