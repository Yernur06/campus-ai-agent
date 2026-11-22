import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../../context/AppContext';
import type { IconName } from './types';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
  accessibilityLabel?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  accessibilityLabel
}: ButtonProps) {
  const { theme } = useApp();
  const colors = {
    primary: { background: theme.colors.primary, foreground: theme.colors.background },
    secondary: { background: theme.colors.surfaceAlt, foreground: theme.colors.text },
    ghost: { background: 'transparent', foreground: theme.colors.primary },
    destructive: { background: theme.colors.danger, foreground: theme.colors.background }
  };
  const color = colors[variant];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: pressed && variant === 'primary'
            ? theme.colors.primaryPressed
            : color.background,
          borderColor: variant === 'secondary' ? theme.colors.border : 'transparent',
          borderRadius: theme.radius.md,
          opacity: isDisabled ? 0.55 : pressed ? 0.82 : 1
        }
      ]}
    >
      {loading ? (
        <ActivityIndicator color={color.foreground} />
      ) : (
        <>
          {icon ? <MaterialCommunityIcons name={icon} size={18} color={color.foreground} /> : null}
          <Text style={[theme.typography.body, styles.label, { color: color.foreground }]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 12
  },
  label: { fontWeight: '700' }
});
