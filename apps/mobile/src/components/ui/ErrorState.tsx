import { MaterialCommunityIcons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { useApp } from '../../context/AppContext';
import { Button } from './Button';

type ErrorStateProps = {
  message: string;
  retryLabel: string;
  onRetry: () => void;
  accessibilityLabel?: string;
};

export function ErrorState({ message, retryLabel, onRetry, accessibilityLabel }: ErrorStateProps) {
  const { theme } = useApp();

  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLabel={accessibilityLabel ?? message}
      style={styles.container}
    >
      <MaterialCommunityIcons name="alert-circle-outline" size={36} color={theme.colors.danger} />
      <Text style={[theme.typography.body, styles.message, { color: theme.colors.text }]}>
        {message}
      </Text>
      <Button label={retryLabel} onPress={onRetry} variant="secondary" icon="refresh" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { alignItems: 'center', justifyContent: 'center', gap: 14, padding: 24 },
  message: { textAlign: 'center' }
});
