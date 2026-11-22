import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../../context/AppContext';

type SectionHeaderProps = {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
};

export function SectionHeader({ title, actionLabel, onAction }: SectionHeaderProps) {
  const { theme } = useApp();

  return (
    <View style={styles.row}>
      <Text style={[theme.typography.subtitle, { color: theme.colors.text, flex: 1 }]}>
        {title}
      </Text>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          hitSlop={8}
        >
          <Text style={[theme.typography.caption, { color: theme.colors.primary }]}>
            {actionLabel}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 }
});
