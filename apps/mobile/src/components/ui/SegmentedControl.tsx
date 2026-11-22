import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useApp } from '../../context/AppContext';

export type SegmentOption<Value extends string> = {
  label: string;
  value: Value;
};

type SegmentedControlProps<Value extends string> = {
  options: readonly SegmentOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  accessibilityLabel: string;
};

export function SegmentedControl<Value extends string>({
  options,
  value,
  onChange,
  accessibilityLabel
}: SegmentedControlProps<Value>) {
  const { theme } = useApp();

  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
      style={[styles.container, {
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.md,
        padding: theme.spacing.xs
      }]}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, {
              backgroundColor: selected ? theme.colors.surface : 'transparent',
              borderRadius: theme.radius.sm
            }, selected ? theme.shadows.subtle : undefined]}
          >
            <Text style={[theme.typography.caption, {
              color: selected ? theme.colors.text : theme.colors.textMuted,
              fontWeight: selected ? '700' : '500'
            }]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexDirection: 'row', gap: 4 },
  segment: { flex: 1, minHeight: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 }
});
