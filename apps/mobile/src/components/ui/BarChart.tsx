import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';
import { useApp } from '../../context/AppContext';
import type { ChartPoint } from './LineChart';

type BarChartProps = {
  data: readonly ChartPoint[];
  accessibilityLabel: string;
  height?: number;
};

export function BarChart({ data, accessibilityLabel, height = 160 }: BarChartProps) {
  const { theme } = useApp();
  const { width: screenWidth } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const width = measuredWidth || Math.max(180, screenWidth - 96);
  const inset = 12;
  const plotWidth = Math.max(1, width - inset * 2);
  const plotHeight = Math.max(1, height - inset * 2);
  const maxValue = Math.max(1, ...data.map((point) => point.value));
  const slotWidth = plotWidth / Math.max(data.length, 1);
  const barWidth = slotWidth * 0.56;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      onLayout={(event) => setMeasuredWidth(event.nativeEvent.layout.width)}
    >
      <Svg width={width} height={height}>
        <Line
          x1={inset}
          y1={height - inset}
          x2={width - inset}
          y2={height - inset}
          stroke={theme.colors.border}
          strokeWidth={1}
        />
        {data.map((point, index) => {
          const barHeight = Math.max(0, (point.value / maxValue) * plotHeight);
          return (
            <Rect
              key={point.label}
              x={inset + index * slotWidth + (slotWidth - barWidth) / 2}
              y={height - inset - barHeight}
              width={barWidth}
              height={barHeight}
              rx={theme.radius.sm}
              fill={index === data.length - 1 ? theme.colors.accent : theme.colors.primary}
            />
          );
        })}
      </Svg>
      <View style={styles.labels}>
        {data.map((point) => (
          <Text key={point.label} numberOfLines={1} style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
            {point.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  labels: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 }
});
