import type { PropsWithChildren } from 'react';

import { EmptyState } from './empty-state';
import { Header } from './header';
import { Screen } from './screen';

type FeaturePlaceholderProps = PropsWithChildren<{
  readonly title: string;
  readonly description: string;
}>;

export function FeaturePlaceholder({ title, description, children }: FeaturePlaceholderProps) {
  return (
    <Screen>
      <Header title={title} />
      <EmptyState description={description} title={title} />
      {children}
    </Screen>
  );
}
