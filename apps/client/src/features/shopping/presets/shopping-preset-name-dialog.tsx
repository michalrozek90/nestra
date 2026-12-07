import { SHOPPING_PRESET_NAME_MAX_LENGTH } from '@nestra/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, TextInput } from 'react-native-paper';

import { ActionDialog } from '@/components/action-dialog';
import { Button } from '@/components/button';
import { useNestraTheme } from '@/theme/themes';

import { parseShoppingPresetName } from '../home/shopping-home-state';

export type ShoppingPresetDialogMode =
  | { readonly kind: 'create' }
  | { readonly kind: 'saveFromList' }
  | { readonly kind: 'rename'; readonly presetId: string; readonly name: string };

export type ShoppingPresetCommand =
  | { readonly kind: 'create'; readonly name: string }
  | { readonly kind: 'saveFromList'; readonly name: string }
  | { readonly kind: 'rename'; readonly presetId: string; readonly name: string };

type ShoppingPresetNameDialogProps = {
  readonly mode: ShoppingPresetDialogMode;
  readonly isSaving: boolean;
  readonly hasError: boolean;
  readonly errorMessage?: string;
  readonly onClose: () => void;
  readonly onSubmit: (command: ShoppingPresetCommand) => void;
};

export function ShoppingPresetNameDialog({
  mode,
  isSaving,
  hasError,
  errorMessage,
  onClose,
  onSubmit,
}: ShoppingPresetNameDialogProps) {
  const { t } = useTranslation('shoppingPreset');
  const theme = useNestraTheme();
  const [name, setName] = useState(mode.kind === 'rename' ? mode.name : '');
  const parsedName = parseShoppingPresetName(name);

  function submit() {
    if (isSaving || parsedName === null) {
      return;
    }

    if (mode.kind === 'create') {
      onSubmit({ kind: 'create', name: parsedName });
      return;
    }

    if (mode.kind === 'saveFromList') {
      onSubmit({ kind: 'saveFromList', name: parsedName });
      return;
    }

    onSubmit({ kind: 'rename', presetId: mode.presetId, name: parsedName });
  }

  return (
    <ActionDialog
      actionLayout="side-by-side"
      description={t('nameDescription')}
      descriptionAccessory={
        <>
          <TextInput
            accessibilityLabel={t('name')}
            autoFocus
            disabled={isSaving}
            label={t('name')}
            maxLength={SHOPPING_PRESET_NAME_MAX_LENGTH}
            mode="outlined"
            onChangeText={setName}
            onSubmitEditing={submit}
            returnKeyType="done"
            value={name}
          />
          {hasError ? (
            <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
              {errorMessage ?? t('saveError')}
            </Text>
          ) : null}
        </>
      }
      dismissable={!isSaving}
      onDismiss={onClose}
      title={
        mode.kind === 'rename'
          ? t('renameTitle')
          : mode.kind === 'saveFromList'
            ? t('saveListAsPresetTitle')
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
