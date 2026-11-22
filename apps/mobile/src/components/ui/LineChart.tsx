import { useState } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Line, Polyline } from 'react-native-svg';
import { useApp } from '../../context/AppContext';

export type ChartPoint = {
  label: string;
  value: number;
};

type LineChartProps = {
  data: readonly ChartPoint[];
  accessibilityLabel: string;
  height?: number;
};

export function LineChart({ data, accessibilityLabel, height = 160 }: LineChartProps) {
  const { theme } = useApp();
  const { width: screenWidth } = useWindowDimensions();
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const width = measuredWidth || Math.max(180, screenWidth - 96);
  const inset = 12;
  const plotWidth = Math.max(1, width - inset * 2);
  const plotHeight = Math.max(1, height - inset * 2);
  const values = data.map((point) => point.value);
  const minimum = Math.min(0, ...values);
  const maximum = Math.max(1, ...values);
  const range = maximum - minimum || 1;
  const coordinates = data.map((point, index) => ({
    x: inset + (data.length < 2 ? plotWidth / 2 : (index / (data.length - 1)) * plotWidth),
    y: inset + plotHeight - ((point.value - minimum) / range) * plotHeight
  }));
  const points = coordinates.map(({ x, y }) => `${x},${y}`).join(' ');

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
        {data.length > 1 ? (
          <Polyline
            points={points}
            fill="none"
            stroke={theme.colors.accent}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {coordinates.map((point, index) => (
          <Circle
            key={`${data[index]?.label ?? index}`}
            cx={point.x}
            cy={point.y}
            r={4}
            fill={theme.colors.primary}
          />
        ))}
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
