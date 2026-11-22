import { StyleSheet, Text, View } from 'react-native';
import { useApp } from '../../context/AppContext';

export type StatusVariant = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

type StatusBadgeProps = {
  label: string;
  variant?: StatusVariant;
  accessibilityLabel?: string;
};

export function StatusBadge({
  label,
  variant = 'neutral',
  accessibilityLabel
}: StatusBadgeProps) {
  const { theme } = useApp();
  const colors = {
    success: theme.colors.success,
    warning: theme.colors.warning,
    danger: theme.colors.danger,
    info: theme.colors.info,
    neutral: theme.colors.textMuted
  };

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel ?? label}
      style={[styles.badge, {
        backgroundColor: theme.colors.surfaceAlt,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.full
      }]}
    >
      <Text style={[theme.typography.caption, styles.text, { color: colors[variant] }]}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', borderWidth: 1, paddingHorizontal: 10, paddingVertical: 5 },
  text: { fontWeight: '700' }
});
