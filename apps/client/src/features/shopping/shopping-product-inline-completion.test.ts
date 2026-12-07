import {
  findRememberedShoppingProductIdByDraftName,
  getInlineShoppingProductCompletion,
  type ShoppingProductSuggestionCandidate,
} from '@nestra/contracts';
import { describe, expect, it } from 'vitest';

function product(
  partial: Partial<ShoppingProductSuggestionCandidate> &
    Pick<ShoppingProductSuggestionCandidate, 'id' | 'name'>,
): ShoppingProductSuggestionCandidate {
  return {
    archivedAt: null,
    lastUsedAt: null,
    usageCount: 0,
    ...partial,
  };
}

describe('shopping product inline completion', () => {
  const suggestions = [
    product({ id: 'eggs', name: 'Jajka' }),
    product({ id: 'milk', name: 'Mleko' }),
  ];

  it('shows only a prefix ghost suffix for the first matching remembered product', () => {
    expect(getInlineShoppingProductCompletion('Jaj', suggestions)).toEqual({
      productId: 'eggs',
      fullName: 'Jajka',
      ghostSuffix: 'ka',
    });
  });

  it('returns null when the draft is empty, exact, or has no prefix match', () => {
    expect(getInlineShoppingProductCompletion('', suggestions)).toBeNull();
    expect(getInlineShoppingProductCompletion('Jajka', suggestions)).toBeNull();
    expect(getInlineShoppingProductCompletion('Bread', suggestions)).toBeNull();
  });

  it('resolves a remembered product id only after the draft fully matches a suggestion', () => {
    expect(findRememberedShoppingProductIdByDraftName('Jaj', suggestions)).toBeNull();
    expect(findRememberedShoppingProductIdByDraftName('Jajka', suggestions)).toBe('eggs');
    expect(findRememberedShoppingProductIdByDraftName('New item', suggestions)).toBeNull();
  });

  it('requires Enter to accept inline completion before a remembered product can be added', () => {
    const completion = getInlineShoppingProductCompletion('Jaj', suggestions);

    expect(completion).not.toBeNull();
    expect(findRememberedShoppingProductIdByDraftName('Jaj', suggestions)).toBeNull();

    const acceptedName = completion?.fullName ?? '';
    expect(findRememberedShoppingProductIdByDraftName(acceptedName, suggestions)).toBe('eggs');
    expect(getInlineShoppingProductCompletion(acceptedName, suggestions)).toBeNull();
  });
});
