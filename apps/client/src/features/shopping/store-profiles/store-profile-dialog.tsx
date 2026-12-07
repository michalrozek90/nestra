import {
  SHOPPING_STORE_PROFILE_NAME_MAX_LENGTH,
  shoppingStoreProfileNameSchema,
} from '@nestra/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, TextInput } from 'react-native-paper';

import { ActionDialog } from '@/components/action-dialog';
import { Button } from '@/components/button';
import { useNestraTheme } from '@/theme/themes';

import type { StoreProfileCommand } from './store-profiles-api';

export type StoreProfileDialogMode =
  | { readonly kind: 'create' }
  | { readonly kind: 'rename' | 'delete'; readonly profileId: string; readonly name: string };

type StoreProfileDialogProps = {
  readonly mode: StoreProfileDialogMode;
  readonly isSaving: boolean;
  readonly hasError: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (command: StoreProfileCommand) => void;
};

export function StoreProfileDialog({
  mode,
  isSaving,
  hasError,
  onClose,
  onSubmit,
}: StoreProfileDialogProps) {
  const { t } = useTranslation('settings');
  const theme = useNestraTheme();
  const [name, setName] = useState(mode.kind === 'rename' ? mode.name : '');
  const parsedName = shoppingStoreProfileNameSchema.safeParse(name);
  const isDeleting = mode.kind === 'delete';
  const canSubmit = !isSaving && (isDeleting || parsedName.success);

  function submit() {
    if (!canSubmit) {
      return;
    }
    if (mode.kind === 'delete') {
      onSubmit({ kind: 'delete', profileId: mode.profileId });
    } else if (parsedName.success) {
      onSubmit(
        mode.kind === 'create'
          ? { kind: 'create', name: parsedName.data }
          : { kind: 'rename', profileId: mode.profileId, name: parsedName.data },
      );
    }
  }

  return (
    <ActionDialog
      actionLayout="side-by-side"
      description={
        isDeleting
          ? t('storeProfiles.deleteDescription', { name: mode.name })
          : t('storeProfiles.nameDescription')
      }
      descriptionAccessory={
        <>
          {!isDeleting ? (
            <TextInput
              accessibilityLabel={t('storeProfiles.name')}
              autoFocus
              disabled={isSaving}
              label={t('storeProfiles.name')}
              maxLength={SHOPPING_STORE_PROFILE_NAME_MAX_LENGTH}
              mode="outlined"
              onChangeText={setName}
              onSubmitEditing={submit}
              returnKeyType="done"
              value={name}
            />
          ) : null}
          {hasError ? (
            <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
              {t('storeProfiles.saveError')}
            </Text>
          ) : null}
        </>
      }
      dismissable={!isSaving}
      onDismiss={onClose}
      title={t(`storeProfiles.${mode.kind}`)}
      visible
    >
      <Button
        isCompact
        isDisabled={isSaving}
        label={t('storeProfiles.cancel')}
        onPress={onClose}
        variant="secondary"
      />
      <Button
        isCompact
        isDisabled={!canSubmit}
        isLoading={isSaving}
        label={isDeleting ? t('storeProfiles.delete') : t('storeProfiles.save')}
        onPress={submit}
        variant={isDeleting ? 'destructive' : 'primary'}
      />
    </ActionDialog>
  );
}
