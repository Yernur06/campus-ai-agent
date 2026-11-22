import { StyleSheet, View } from 'react-native';
import { useApp } from '../../context/AppContext';

type ProgressBarProps = {
  value: number;
  accessibilityLabel: string;
  height?: number;
};

export function ProgressBar({ value, accessibilityLabel, height = 8 }: ProgressBarProps) {
  const { theme } = useApp();
  const progress = Math.max(0, Math.min(100, value));

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: progress }}
      style={[styles.track, {
        height,
        backgroundColor: theme.colors.surfaceAlt,
        borderRadius: theme.radius.full
      }]}
    >
      <View style={{
        width: `${progress}%`,
        height: '100%',
        backgroundColor: theme.colors.accent,
        borderRadius: theme.radius.full
      }} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden', width: '100%' }
});
