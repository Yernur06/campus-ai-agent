import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useApp } from '../../context/AppContext';
import type { IconName } from './types';

type Trend = 'up' | 'down' | 'neutral';

type StatCardProps = {
  label: string;
  value: string;
  delta?: string;
  trend?: Trend;
  icon?: IconName;
  accessibilityLabel?: string;
};

export function StatCard({
  label,
  value,
  delta,
  trend = 'neutral',
  icon,
  accessibilityLabel
}: StatCardProps) {
  const { theme } = useApp();
  const trendColor = trend === 'up'
    ? theme.colors.success
    : trend === 'down'
      ? theme.colors.danger
      : theme.colors.textMuted;
  const trendIcon: Record<Trend, IconName> = {
    up: 'trending-up',
    down: 'trending-down',
    neutral: 'minus'
  };

  return (
    <View
      accessible
      accessibilityLabel={accessibilityLabel ?? `${label}: ${value}${delta ? `, ${delta}` : ''}`}
      style={[styles.card, {
        backgroundColor: theme.colors.surface,
        borderColor: theme.colors.border,
        borderRadius: theme.radius.lg,
        padding: theme.spacing.md
      }, theme.shadows.subtle]}
    >
      {icon ? <MaterialCommunityIcons name={icon} size={20} color={theme.colors.accent} /> : null}
      <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>{label}</Text>
      <Text style={[theme.typography.numeric, styles.value, { color: theme.colors.text }]}>{value}</Text>
      {delta ? (
        <View style={styles.delta}>
          <MaterialCommunityIcons name={trendIcon[trend]} size={16} color={trendColor} />
          <Text style={[theme.typography.caption, { color: trendColor }]}>{delta}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 140, borderWidth: 1, gap: 6 },
  value: { fontVariant: ['tabular-nums'] },
  delta: { flexDirection: 'row', alignItems: 'center', gap: 4 }
});
