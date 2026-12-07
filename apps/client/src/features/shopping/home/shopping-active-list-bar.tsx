import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Menu, Text } from 'react-native-paper';

import { Button } from '@/components/button';
import { getResponsiveLayout } from '@/theme/breakpoints';
import { spacing, typography } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import { useResolvedActiveShoppingList } from '../active-shopping-list';
import { ShoppingListNameDialog, type ShoppingListDialogMode } from './shopping-list-name-dialog';
import { useShoppingHome } from './use-shopping-home';

export function ShoppingActiveListBar({ userId }: { readonly userId: string }) {
  const { t } = useTranslation('shoppingHome');
  const theme = useNestraTheme();
  const { width } = useWindowDimensions();
  const isCompact = getResponsiveLayout(width) === 'compact';
  const { listsQuery, lists, selectedList, selectList } = useResolvedActiveShoppingList();
  const { mutation, runCommand } = useShoppingHome(userId);
  const [dialog, setDialog] = useState<ShoppingListDialogMode | null>(null);
  const [isSwitchOpen, setIsSwitchOpen] = useState(false);

  function openCreate() {
    mutation.reset();
    setDialog({ kind: 'create' });
  }

  function openRename() {
    if (selectedList === null) {
      return;
    }

    mutation.reset();
    setDialog({ kind: 'rename', listId: selectedList.id, name: selectedList.name });
  }

  if (!listsQuery.isSuccess) {
    return null;
  }

  return (
    <View style={styles.section}>
      <View style={styles.identity}>
        <Text style={[styles.label, { color: theme.colors.onSurfaceVariant }]}>
          {t('activeListLabel')}
        </Text>
        <Text accessibilityRole="header" numberOfLines={2} style={styles.name}>
          {selectedList === null ? t('noActiveList') : selectedList.name}
        </Text>
      </View>
      <View style={[styles.actions, isCompact ? styles.actionsCompact : null]}>
        <Button isFullWidth={isCompact} label={t('create')} onPress={openCreate} />
        {selectedList === null ? null : (
          <Button
            isFullWidth={isCompact}
            label={t('rename')}
            onPress={openRename}
            variant="secondary"
          />
        )}
        {lists.length < 2 ? null : (
          <Menu
            anchor={
              <Button
                isFullWidth={isCompact}
                label={t('switchList')}
                onPress={() => setIsSwitchOpen(true)}
                variant="secondary"
              />
            }
            onDismiss={() => setIsSwitchOpen(false)}
            visible={isSwitchOpen}
          >
            {lists.map((list) => (
              <Menu.Item
                key={list.id}
                {...(list.id === selectedList?.id ? { leadingIcon: 'check' } : {})}
                onPress={() => {
                  setIsSwitchOpen(false);
                  selectList(list.id);
                }}
                title={
                  list.id === selectedList?.id
                    ? t('activeListChoice', { name: list.name })
                    : list.name
                }
              />
            ))}
          </Menu>
        )}
      </View>
      {dialog ? (
        <ShoppingListNameDialog
          hasError={mutation.isError}
          isSaving={mutation.isPending}
          key={dialog.kind === 'rename' ? dialog.listId : 'create'}
          mode={dialog}
          onClose={() => {
            if (!mutation.isPending) {
              setDialog(null);
            }
          }}
          onSubmit={(command) => {
            void runCommand(command).then((list) => {
              if (!list) {
                return;
              }

              selectList(list.id);
              setDialog(null);
            });
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionsCompact: {
    flexDirection: 'column',
  },
  identity: {
    gap: spacing.xs,
  },
  label: {
    ...typography.supporting,
  },
  name: {
    ...typography.cardTitle,
  },
  section: {
    gap: spacing.md,
  },
});
