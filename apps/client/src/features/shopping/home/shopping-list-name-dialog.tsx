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
  const [name, setName] = useState(mode.kind === 'rename' ? mode.name : '');
  const parsedName = parseShoppingListName(name);

  function submit() {
    if (isSaving || parsedName === null) {
      return;
    }

    onSubmit(
      mode.kind === 'create'
        ? { kind: 'create', name: parsedName }
        : { kind: 'rename', listId: mode.listId, name: parsedName },
    );
  }

  return (
    <ActionDialog
      description={t('nameDescription')}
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
      title={mode.kind === 'create' ? t('createTitle') : t('renameTitle')}
      visible
    >
      <Button isDisabled={isSaving} label={t('cancel')} onPress={onClose} variant="secondary" />
      <Button
        isDisabled={isSaving || parsedName === null}
        isLoading={isSaving}
        label={t('save')}
        onPress={submit}
      />
    </ActionDialog>
  );
}
