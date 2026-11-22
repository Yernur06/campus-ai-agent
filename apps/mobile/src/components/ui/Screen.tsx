import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useApp } from '../../context/AppContext';

type ScreenProps = {
  children: ReactNode;
  scrollable?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  padding?: keyof ReturnType<typeof useApp>['theme']['spacing'];
  style?: StyleProp<ViewStyle>;
  contentContainerStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
};

export function Screen({
  children,
  scrollable = true,
  refreshing = false,
  onRefresh,
  padding = 'lg',
  style,
  contentContainerStyle,
  accessibilityLabel
}: ScreenProps) {
  const { theme } = useApp();

  return (
    <SafeAreaView
      edges={['top', 'right', 'bottom', 'left']}
      style={[styles.safeArea, { backgroundColor: theme.colors.background }, style]}
      accessibilityLabel={accessibilityLabel}
    >
      {scrollable ? (
        <ScrollView
          contentContainerStyle={[
            styles.content,
            { padding: theme.spacing[padding] },
            contentContainerStyle
          ]}
          keyboardShouldPersistTaps="handled"
          refreshControl={onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={theme.colors.primary}
              colors={[theme.colors.primary]}
            />
          ) : undefined}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.content, { padding: theme.spacing[padding] }, contentContainerStyle]}>
          {children}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  content: { flexGrow: 1, gap: 16 }
});
