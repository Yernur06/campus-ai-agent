import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useApp } from '../../context/AppContext';
import { Button } from './Button';
import type { IconName } from './types';

type EmptyStateProps = {
  icon: IconName;
  text: string;
  title?: string;
  actionLabel?: string;
  onAction?: () => void;
  accessibilityLabel?: string;
};

export function EmptyState({
  icon,
  text,
  title,
  actionLabel,
  onAction,
  accessibilityLabel
}: EmptyStateProps) {
  const { theme } = useApp();

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      style={styles.container}
    >
      <View style={[styles.iconWrap, {
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.full
      }]}>
        <MaterialCommunityIcons name={icon} size={32} color={theme.colors.accent} />
      </View>
      {title ? (
        <Text style={[theme.typography.subtitle, styles.centered, { color: theme.colors.text }]}>
          {title}
        </Text>
      ) : null}
      <Text style={[theme.typography.body, styles.centered, { color: theme.colors.textMuted }]}>
        {text}
      </Text>
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} variant="secondary" />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24 },
  iconWrap: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center' },
  centered: { textAlign: 'center' }
});
