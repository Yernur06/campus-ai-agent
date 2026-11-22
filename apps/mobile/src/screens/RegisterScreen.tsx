import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import TopActions from '../components/TopActions';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import type { RootStackParamList } from '../types/navigation';

type RegisterScreenProps = NativeStackScreenProps<RootStackParamList, 'Register'>;

export default function RegisterScreen({ navigation }: RegisterScreenProps) {
  const { theme, themeName, language } = useApp();
  const t = translations[language];

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <ScrollView
        contentContainerStyle={[styles.container, { padding: theme.spacing.lg }]}
        keyboardShouldPersistTaps="handled"
      >
        <TopActions showLogout={false} />
        <View style={[styles.card, { backgroundColor: theme.colors.surfaceMuted, borderColor: theme.colors.border }]}>
          <Text style={[styles.title, { color: theme.colors.text }]}>{t.registerTitle}</Text>
          <Text style={[styles.message, { color: theme.colors.mutedText }]}>{t.registrationUnavailable}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => navigation.replace('Login')}
            style={({ pressed }) => [
              styles.button,
              { backgroundColor: pressed ? theme.colors.primaryPressed : theme.colors.primary }
            ]}
          >
            <Text style={[styles.buttonText, { color: theme.colors.background }]}>{t.backToLogin}</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  container: { flexGrow: 1, justifyContent: 'center' },
  card: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    padding: 28,
    borderRadius: 24,
    borderWidth: 1,
    gap: 18
  },
  title: { fontSize: 28, fontWeight: '800' },
  message: { fontSize: 16, lineHeight: 24 },
  button: { minHeight: 54, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  buttonText: { fontSize: 16, fontWeight: '800' }
});
