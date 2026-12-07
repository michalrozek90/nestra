import type { StoreProfileChange, StoreProfileCommand } from './store-profiles-api';

export function nextOpenedProfileIdAfterDialog(input: {
  readonly changeKind: StoreProfileChange['kind'];
  readonly changedProfileId: string;
  readonly commandKind: StoreProfileCommand['kind'];
  readonly openedProfileId: string | null;
  readonly visibleOpenedProfileId: string | undefined;
}): string | null {
  if (input.commandKind === 'create' && input.changeKind === 'saved') {
    return input.changedProfileId;
  }

  if (
    input.commandKind === 'delete' &&
    input.changeKind === 'deleted' &&
    input.visibleOpenedProfileId === input.changedProfileId
  ) {
    return null;
  }

  return input.openedProfileId;
}
