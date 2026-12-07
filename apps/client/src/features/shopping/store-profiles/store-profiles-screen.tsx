import { useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { IconButton, Text } from 'react-native-paper';

import { Button } from '@/components/button';
import { Header } from '@/components/header';
import { PageLoader } from '@/components/page-loader';
import { Screen } from '@/components/screen';
import { SectionHeader } from '@/components/section-header';
import { getResponsiveLayout } from '@/theme/breakpoints';
import { spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

import { getOrderedCategories } from './category-order';
import { nextOpenedProfileIdAfterDialog } from './opened-profile-after-dialog';
import { StoreCategoryOrder } from './store-category-order';
import { StoreProfileListRow } from './store-profile-list-row';
import { StoreProfileDialog, type StoreProfileDialogMode } from './store-profile-dialog';
import type { StoreProfileCommand } from './store-profiles-api';
import { useStoreProfiles } from './use-store-profiles';

export function StoreProfilesScreen({ userId }: { readonly userId: string }) {
  const { t } = useTranslation('settings');
  const router = useRouter();
  const theme = useNestraTheme();
  const { width } = useWindowDimensions();
  const isCompact = getResponsiveLayout(width) === 'compact';
  const { profilesQuery, mutation, runCommand } = useStoreProfiles(userId);
  const [openedProfileId, setOpenedProfileId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<StoreProfileDialogMode | null>(null);

  const snapshot = profilesQuery.data;
  const profiles = snapshot?.collection.profiles ?? [];
  const defaultProfileId = snapshot?.collection.lastSelectedProfileId;
  const openedProfile =
    profiles.find(({ id }) => id === openedProfileId) ??
    profiles.find(({ id }) => id === defaultProfileId) ??
    profiles[0];
  const pendingOrder =
    mutation.isPending &&
    mutation.variables?.kind === 'reorder' &&
    mutation.variables.profileId === openedProfile?.id
      ? mutation.variables.categoryIds
      : undefined;
  const ordered =
    snapshot && openedProfile
      ? getOrderedCategories(snapshot.categories, pendingOrder ?? openedProfile.categoryIds)
      : undefined;
  const isBusy = mutation.isPending || !profilesQuery.isSuccess;

  function openDialog(mode: StoreProfileDialogMode) {
    mutation.reset();
    setDialog(mode);
  }

  async function submitDialog(command: StoreProfileCommand) {
    const visibleOpenedProfileId = openedProfile?.id;
    const change = await runCommand(command);
    if (!change) {
      return;
    }

    setOpenedProfileId((openedProfileId) =>
      nextOpenedProfileIdAfterDialog({
        changeKind: change.kind,
        changedProfileId: change.kind === 'saved' ? change.profile.id : change.profileId,
        commandKind: command.kind,
        openedProfileId,
        visibleOpenedProfileId,
      }),
    );
    setDialog(null);
  }

  return (
    <Screen>
      <View style={styles.topBar}>
        <IconButton
          accessibilityLabel={t('storeProfiles.back')}
          icon="arrow-left"
          onPress={() => {
            if (router.canGoBack()) {
              router.back();
              return;
            }

            router.dismissTo('/shopping/settings');
          }}
        />
        <View style={styles.title}>
          <Header title={t('storeProfiles.title')} />
        </View>
      </View>
      {profilesQuery.isPending ? (
        <PageLoader accessibilityLabel={t('storeProfiles.loading')} />
      ) : null}
      {profilesQuery.isError ? (
        <View style={styles.section}>
          <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
            {t('storeProfiles.loadError')}
          </Text>
          <View style={styles.actions}>
            <Button
              isLoading={profilesQuery.isFetching}
              label={t('storeProfiles.retry')}
              onPress={() => void profilesQuery.refetch()}
              variant="secondary"
            />
          </View>
        </View>
      ) : null}
      {snapshot ? (
        <View style={[styles.columns, !isCompact && styles.desktopColumns]}>
          <View style={[styles.section, !isCompact && styles.profileColumn]}>
            <SectionHeader title={t('storeProfiles.profiles')} />
            <View style={styles.actions}>
              <Button
                isDisabled={isBusy}
                label={t('storeProfiles.create')}
                onPress={() => openDialog({ kind: 'create' })}
              />
            </View>
            {profiles.length === 0 ? <Text>{t('storeProfiles.empty')}</Text> : null}
            {profiles.length > 0 ? (
              <View
                accessibilityLabel={t('storeProfiles.profiles')}
                accessibilityRole="radiogroup"
                style={styles.profileList}
              >
                {profiles.map((profile) => (
                  <StoreProfileListRow
                    defaultDescription={
                      profile.id === defaultProfileId
                        ? t('storeProfiles.defaultProfile')
                        : undefined
                    }
                    deleteLabel={t('storeProfiles.delete')}
                    isDisabled={isBusy}
                    isSelected={profile.id === openedProfile?.id}
                    key={profile.id}
                    name={profile.name}
                    onDelete={() =>
                      openDialog({
                        kind: 'delete',
                        profileId: profile.id,
                        name: profile.name,
                      })
                    }
                    onRename={() =>
                      openDialog({
                        kind: 'rename',
                        profileId: profile.id,
                        name: profile.name,
                      })
                    }
                    onSelect={() => {
                      mutation.reset();
                      setOpenedProfileId(profile.id);
                    }}
                    openedProfileHint={t('storeProfiles.openedProfile')}
                    renameLabel={t('storeProfiles.rename')}
                  />
                ))}
              </View>
            ) : null}
          </View>
          {openedProfile && ordered ? (
            <View style={[styles.section, !isCompact && styles.editorColumn]}>
              <SectionHeader
                title={t('storeProfiles.categoryOrder', { name: openedProfile.name })}
              />
              {openedProfile.id !== defaultProfileId ? (
                <View style={styles.actions}>
                  <Button
                    isDisabled={isBusy}
                    label={t('storeProfiles.makeDefault')}
                    onPress={() => void runCommand({ kind: 'select', profileId: openedProfile.id })}
                    variant="secondary"
                  />
                </View>
              ) : null}
              {!ordered.isComplete ? (
                <View style={styles.section}>
                  <Text accessibilityRole="alert">{t('storeProfiles.refreshOrder')}</Text>
                  <View style={styles.actions}>
                    <Button
                      isLoading={profilesQuery.isFetching}
                      label={t('storeProfiles.retry')}
                      onPress={() => void profilesQuery.refetch()}
                      variant="secondary"
                    />
                  </View>
                </View>
              ) : (
                <Text style={{ color: theme.colors.onSurfaceVariant }}>
                  {t('storeProfiles.reorderHint')}
                </Text>
              )}
              {mutation.isError && !dialog ? (
                <Text accessibilityRole="alert" style={{ color: theme.colors.error }}>
                  {t('storeProfiles.saveError')}
                </Text>
              ) : null}
              <StoreCategoryOrder
                categories={ordered.categories}
                isDisabled={isBusy || !ordered.isComplete}
                key={openedProfile.id}
                onReorder={(categoryIds) =>
                  void runCommand({ kind: 'reorder', profileId: openedProfile.id, categoryIds })
                }
              />
            </View>
          ) : null}
        </View>
      ) : null}
      {dialog ? (
        <StoreProfileDialog
          hasError={mutation.isError}
          isSaving={mutation.isPending}
          mode={dialog}
          onClose={() => {
            mutation.reset();
            setDialog(null);
          }}
          onSubmit={(command) => void submitDialog(command)}
        />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  actions: { alignItems: 'flex-start', flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  columns: { gap: spacing.xl },
  desktopColumns: { alignItems: 'flex-start', flexDirection: 'row' },
  editorColumn: { flex: 1, minWidth: 0 },
  profileColumn: { width: '33%' },
  profileList: { gap: spacing.md },
  section: { gap: spacing.md },
  title: { flex: 1 },
  topBar: { alignItems: 'center', flexDirection: 'row', marginHorizontal: -spacing.sm },
});
