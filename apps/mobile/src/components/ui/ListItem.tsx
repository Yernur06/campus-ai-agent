import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../../context/AppContext';
import type { IconName } from './types';

type ListItemProps = {
  icon: IconName;
  title: string;
  subtitle?: string;
  rightValue?: string;
  onPress?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
  selected?: boolean;
  accessibilityHint?: string;
  accessibilityLabel?: string;
};

export function ListItem({
  icon,
  title,
  subtitle,
  rightValue,
  onPress,
  onLongPress,
  disabled = false,
  selected = false,
  accessibilityHint,
  accessibilityLabel
}: ListItemProps) {
  const { theme } = useApp();

  return (
    <Pressable
      accessibilityRole={onPress || onLongPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel ?? [title, subtitle, rightValue].filter(Boolean).join('. ')}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => [styles.row, {
        backgroundColor: selected ? theme.colors.selected : theme.colors.surface,
        borderColor: selected ? theme.colors.primary : theme.colors.border,
        borderRadius: theme.radius.md,
        padding: theme.spacing.md,
        opacity: disabled ? 0.55 : pressed ? 0.78 : 1
      }]}
    >
      <View style={[styles.iconWrap, {
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.md
      }]}>
        <MaterialCommunityIcons name={icon} size={22} color={theme.colors.primary} />
      </View>
      <View style={styles.copy}>
        <Text style={[theme.typography.body, styles.title, { color: theme.colors.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>{subtitle}</Text>
        ) : null}
      </View>
      {rightValue ? (
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>{rightValue}</Text>
      ) : null}
      {onPress ? <MaterialCommunityIcons name="chevron-right" size={22} color={theme.colors.textMuted} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1 },
  iconWrap: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  copy: { flex: 1, gap: 2 },
  title: { fontWeight: '600' }
});
