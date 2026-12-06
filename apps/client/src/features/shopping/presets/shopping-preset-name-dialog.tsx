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
  | { readonly kind: 'rename'; readonly presetId: string; readonly name: string };

export type ShoppingPresetCommand =
  | { readonly kind: 'create'; readonly name: string }
  | { readonly kind: 'rename'; readonly presetId: string; readonly name: string };

type ShoppingPresetNameDialogProps = {
  readonly mode: ShoppingPresetDialogMode;
  readonly isSaving: boolean;
  readonly hasError: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (command: ShoppingPresetCommand) => void;
};

export function ShoppingPresetNameDialog({
  mode,
  isSaving,
  hasError,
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

    onSubmit(
      mode.kind === 'create'
        ? { kind: 'create', name: parsedName }
        : { kind: 'rename', presetId: mode.presetId, name: parsedName },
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
            maxLength={SHOPPING_PRESET_NAME_MAX_LENGTH}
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
