export function storeProfileListRowSelectionState(input: {
  readonly isDisabled: boolean;
  readonly isSelected: boolean;
}): {
  readonly accessibilityRole: 'radio';
  readonly accessibilityState: { readonly checked: boolean; readonly disabled: boolean };
  readonly ariaChecked: boolean;
} {
  return {
    accessibilityRole: 'radio',
    accessibilityState: { checked: input.isSelected, disabled: input.isDisabled },
    ariaChecked: input.isSelected,
  };
}

export function storeProfileListRowAccessibilityLabels(input: {
  readonly deleteLabel: string;
  readonly profileName: string;
  readonly renameLabel: string;
}): {
  readonly delete: string;
  readonly rename: string;
} {
  const suffix = input.profileName;

  return {
    rename: `${input.renameLabel}, ${suffix}`,
    delete: `${input.deleteLabel}, ${suffix}`,
  };
}
