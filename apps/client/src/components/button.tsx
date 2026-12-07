import { StyleSheet } from 'react-native';
import { Button as PaperButton } from 'react-native-paper';

import { radii, sizes, spacing } from '@/theme/tokens';
import { useNestraTheme } from '@/theme/themes';

type ButtonVariant = 'primary' | 'secondary' | 'destructive';

type ButtonProps = {
  readonly label: string;
  readonly onPress: () => void;
  readonly variant?: ButtonVariant;
  readonly isDisabled?: boolean;
  readonly accessibilityLabel?: string;
  readonly isLoading?: boolean;
  readonly isFullWidth?: boolean;
  readonly isCompact?: boolean;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  isDisabled = false,
  accessibilityLabel,
  isLoading = false,
  isFullWidth = false,
  isCompact = false,
}: ButtonProps) {
  const theme = useNestraTheme();

  return (
    <PaperButton
      accessibilityLabel={accessibilityLabel ?? label}
      compact={isCompact}
      contentStyle={[styles.content, isCompact ? styles.compactContent : null]}
      disabled={isDisabled || isLoading}
      labelStyle={styles.label}
      mode={variant === 'primary' ? 'contained' : 'outlined'}
      loading={isLoading}
      onPress={onPress}
      style={[styles.button, isFullWidth ? styles.fullWidth : null]}
      {...(variant === 'destructive' ? { textColor: theme.colors.error } : {})}
    >
      {label}
    </PaperButton>
  );
}

const styles = StyleSheet.create({
  button: {
    borderRadius: radii.md,
  },
  content: {
    minHeight: sizes.minimumTouchTarget,
    paddingHorizontal: spacing.xl,
  },
  compactContent: {
    paddingHorizontal: spacing.xs,
  },
  fullWidth: {
    width: '100%',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
});
