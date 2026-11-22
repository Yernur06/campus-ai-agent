import { Pressable, StyleSheet, Text } from 'react-native';
import { useApp } from '../../context/AppContext';

type ChipProps = {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
};

export function Chip({ label, selected = false, onPress, accessibilityLabel }: ChipProps) {
  const { theme } = useApp();
  const content = (
    <Text style={[theme.typography.caption, {
      color: selected ? theme.colors.background : theme.colors.text,
      fontWeight: '600'
    }]}>
      {label}
    </Text>
  );

  const chipStyle = [
    styles.chip,
    {
      backgroundColor: selected ? theme.colors.primary : theme.colors.surface,
      borderColor: selected ? theme.colors.primary : theme.colors.border,
      borderRadius: theme.radius.full
    }
  ];

  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [...chipStyle, { opacity: pressed ? 0.75 : 1 }]}
    >
      {content}
    </Pressable>
  ) : (
    <Text accessibilityLabel={accessibilityLabel ?? label} style={chipStyle}>
      {content}
    </Text>
  );
}

const styles = StyleSheet.create({
  chip: { alignSelf: 'flex-start', borderWidth: 1, paddingHorizontal: 14, paddingVertical: 8 }
});
