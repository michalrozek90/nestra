import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { TextInput } from 'react-native-paper';

import { ActionDialog } from '@/components/action-dialog';
import { Button } from '@/components/button';
import { spacing } from '@/theme/tokens';
import {
  planShoppingProductEntryUpdate,
  shoppingProductEntryEditor,
} from '../shopping-product-row-model';

type ShoppingProductEntryEditorProps = {
  readonly visible: boolean;
  readonly productName: string;
  readonly title: string;
  readonly description: string;
  readonly nameLabel: string;
  readonly saveLabel: string;
  readonly cancelLabel: string;
  readonly isSaving: boolean;
  readonly onDismiss: () => void;
  readonly onSave: (name: string) => void;
};

export function ShoppingProductEntryEditor({
  visible,
  productName,
  title,
  description,
  nameLabel,
  saveLabel,
  cancelLabel,
  isSaving,
  onDismiss,
  onSave,
}: ShoppingProductEntryEditorProps) {
  const [draftName, setDraftName] = useState(productName);
  const entryUpdate = planShoppingProductEntryUpdate({
    currentName: productName,
    draftName,
  });

  return (
    <ActionDialog
      actionLayout="side-by-side"
      description={description}
      descriptionAccessory={
        <TextInput
          accessibilityLabel={nameLabel}
          autoCapitalize="sentences"
          disabled={isSaving}
          label={nameLabel}
          maxLength={shoppingProductEntryEditor.maxLength}
          mode="outlined"
          multiline={shoppingProductEntryEditor.multiline}
          onChangeText={setDraftName}
          scrollEnabled={shoppingProductEntryEditor.scrollEnabled}
          style={styles.input}
          value={draftName}
        />
      }
      dismissable={!isSaving}
      onDismiss={onDismiss}
      title={title}
      visible={visible}
    >
      <Button
        isCompact
        isDisabled={isSaving}
        label={cancelLabel}
        onPress={onDismiss}
        variant="secondary"
      />
      <Button
        isCompact
        isDisabled={entryUpdate === null}
        isLoading={isSaving}
        label={saveLabel}
        onPress={() => {
          if (entryUpdate === null) {
            return;
          }

          onSave(entryUpdate.name);
        }}
      />
    </ActionDialog>
  );
}

const styles = StyleSheet.create({
  input: {
    marginTop: spacing.sm,
    width: '100%',
  },
});
