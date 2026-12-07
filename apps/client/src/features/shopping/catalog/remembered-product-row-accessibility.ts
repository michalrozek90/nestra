export function rememberedProductRowAccessibilityLabels(input: {
  readonly changeCategoryLabel: string;
  readonly productName: string;
  readonly removeLabel: string;
  readonly renameLabel: string;
}): {
  readonly changeCategory: string;
  readonly remove: string;
  readonly rename: string;
} {
  const suffix = input.productName;

  return {
    rename: `${input.renameLabel}, ${suffix}`,
    changeCategory: `${input.changeCategoryLabel}, ${suffix}`,
    remove: `${input.removeLabel}, ${suffix}`,
  };
}
