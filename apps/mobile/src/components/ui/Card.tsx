import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useApp } from '../../context/AppContext';

type CardProps = {
  children: ReactNode;
  variant?: 'surface' | 'alt';
  padding?: keyof ReturnType<typeof useApp>['theme']['spacing'];
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export function Card({
  children,
  variant = 'surface',
  padding = 'lg',
  style,
  accessibilityLabel
}: CardProps) {
  const { theme } = useApp();

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.card,
        {
          backgroundColor: variant === 'alt' ? theme.colors.surfaceAlt : theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
          padding: theme.spacing[padding]
        },
        theme.shadows.card,
        style
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, gap: 12 }
});
