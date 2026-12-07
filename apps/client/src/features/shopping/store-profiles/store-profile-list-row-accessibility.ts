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
