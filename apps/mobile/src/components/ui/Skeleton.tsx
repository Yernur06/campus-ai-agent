import type { DimensionValue } from 'react-native';
import { StyleSheet, View } from 'react-native';
import { useApp } from '../../context/AppContext';

type SkeletonProps = {
  width?: DimensionValue;
  height?: number;
  rounded?: boolean;
  accessibilityLabel: string;
};

export function Skeleton({
  width = '100%',
  height = 18,
  rounded = false,
  accessibilityLabel
}: SkeletonProps) {
  const { theme } = useApp();

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      style={[styles.skeleton, {
        width,
        height,
        borderRadius: rounded ? theme.radius.full : theme.radius.sm,
        backgroundColor: theme.colors.surfaceAlt
      }]}
    />
  );
}

const styles = StyleSheet.create({
  skeleton: { overflow: 'hidden' }
});
