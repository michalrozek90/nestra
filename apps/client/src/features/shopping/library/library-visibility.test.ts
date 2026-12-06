import { describe, expect, it } from 'vitest';

import { withoutPendingEntities } from './library-visibility';

describe('withoutPendingEntities', () => {
  it('hides a pending list and shows it again when undo clears that removal', () => {
    const lists = [
      { id: 'groceries', name: 'Groceries' },
      { id: 'party', name: 'Party' },
    ];
    const hidden = withoutPendingEntities(
      lists,
      [{ kind: 'list', id: 'groceries', name: 'Groceries' }],
      'list',
    );

    expect(hidden.map((list) => list.id)).toEqual(['party']);
    expect(withoutPendingEntities(lists, [], 'list').map((list) => list.id)).toEqual([
      'groceries',
      'party',
    ]);
  });

  it('does not hide a preset when a list removal is pending', () => {
    const presets = [{ id: 'breakfast', name: 'Breakfast' }];

    expect(
      withoutPendingEntities(
        presets,
        [{ kind: 'list', id: 'breakfast', name: 'Breakfast' }],
        'preset',
      ),
    ).toEqual(presets);
  });
});
