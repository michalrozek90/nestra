export function orderChangeIdsNewestFirst(changeIds: readonly string[]): readonly string[] {
  return [...changeIds].reverse();
}
