import { SHOPPING_LIST_NAME_MAX_LENGTH } from '@nestra/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, TextInput } from 'react-native-paper';

import { ActionDialog } from '@/components/action-dialog';
import { Button } from '@/components/button';
import { useNestraTheme } from '@/theme/themes';

import type { ShoppingListCommand } from './shopping-home-api';
import { parseShoppingListName } from './shopping-home-state';

export type ShoppingListDialogMode =
  | { readonly kind: 'create' }
  | { readonly kind: 'createFromPreset'; readonly presetId: string; readonly name: string }
  | { readonly kind: 'rename'; readonly listId: string; readonly name: string };

type ShoppingListNameDialogProps = {
  readonly mode: ShoppingListDialogMode;
  readonly isSaving: boolean;
  readonly hasError: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (command: ShoppingListCommand) => void;
};

export function ShoppingListNameDialog({
  mode,
  isSaving,
  hasError,
  onClose,
  onSubmit,
}: ShoppingListNameDialogProps) {
  const { t } = useTranslation('shoppingHome');
  const theme = useNestraTheme();
  const [name, setName] = useState(
    mode.kind === 'rename' || mode.kind === 'createFromPreset' ? mode.name : '',
  );
  const parsedName = parseShoppingListName(name);

  function submit() {
    if (isSaving || parsedName === null) {
      return;
    }

    if (mode.kind === 'create') {
      onSubmit({ kind: 'create', name: parsedName });
      return;
    }

    if (mode.kind === 'createFromPreset') {
      onSubmit({ kind: 'createFromPreset', presetId: mode.presetId, name: parsedName });
      return;
    }

    onSubmit({ kind: 'rename', listId: mode.listId, name: parsedName });
  }

  return (
    <ActionDialog
      actionLayout="side-by-side"
      description={
        mode.kind === 'createFromPreset' ? t('createFromPresetDescription') : t('nameDescription')
      }
      descriptionAccessory={
        <>
          <TextInput
            accessibilityLabel={t('name')}
            autoFocus
            disabled={isSaving}
            label={t('name')}
            maxLength={SHOPPING_LIST_NAME_MAX_LENGTH}
            mode="outlined"
            onChangeText={setName}
            onSubmitEditing={submit}
            returnKeyType="done"
            value={name}
          />
          {hasError ? (
            <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
              {t('saveError')}
            </Text>
          ) : null}
        </>
      }
      dismissable={!isSaving}
      onDismiss={onClose}
      title={
        mode.kind === 'rename'
          ? t('renameTitle')
          : mode.kind === 'createFromPreset'
            ? t('createFromPresetTitle')
            : t('createTitle')
      }
      visible
    >
      <Button
        isCompact
        isDisabled={isSaving}
        label={t('cancel')}
        onPress={onClose}
        variant="secondary"
      />
      <Button
        isCompact
        isDisabled={isSaving || parsedName === null}
        isLoading={isSaving}
        label={t('save')}
        onPress={submit}
      />
    </ActionDialog>
  );
}
