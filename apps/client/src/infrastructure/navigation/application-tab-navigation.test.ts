import { describe, expect, it } from 'vitest';

import { applicationTabBackBehavior } from './application-tab-navigation';

describe('application tab navigation', () => {
  it('returns from Settings to the previously visited module', () => {
    expect(applicationTabBackBehavior).toBe('history');
  });
});
