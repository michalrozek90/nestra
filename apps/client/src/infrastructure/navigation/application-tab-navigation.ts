import type { ComponentProps } from 'react';

type ApplicationTabBackBehavior = ComponentProps<typeof import('expo-router').Tabs>['backBehavior'];

// Android Back should follow primary-module visits instead of defaulting to the first tab.
export const applicationTabBackBehavior = 'history' satisfies ApplicationTabBackBehavior;
