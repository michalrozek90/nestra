export function shouldSelectShoppingListAfterAdd(input: {
  readonly preferredListIdAtSubmit: string | null;
  readonly preferredListIdAtCompletion: string | null;
  readonly createdNewList: boolean;
}): boolean {
  if (input.createdNewList) {
    return true;
  }

  return input.preferredListIdAtCompletion === input.preferredListIdAtSubmit;
}
