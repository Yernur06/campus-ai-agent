import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import TopActions from '../components/TopActions';
import { CAMPUS_API_URL } from '../constants/config';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import { ApiError } from '../types/api';

export default function LoginScreen() {
  const { theme, themeName, language, login } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const t = translations[language];
  const hasApiUrl = Boolean(CAMPUS_API_URL?.trim());

  const getLoginError = (error: unknown): string => {
    if (!(error instanceof ApiError)) {
      return t.loginFailed;
    }
    if (error.status === 401) {
      return t.invalidCredentials;
    }
    if (error.status === 429) {
      return t.tooManyAttempts;
    }
    if (error.status === 0) {
      return t.connectionError;
    }
    if (error.status >= 500) {
      return t.serverUnavailable;
    }
    return t.loginFailed;
  };

  const handleSubmit = async () => {
    if (isSubmitting) {
      return;
    }
    if (!email.trim()) {
      Alert.alert(t.errorTitle, t.fillLogin);
      return;
    }
    if (!password) {
      Alert.alert(t.errorTitle, t.fillPassword);
      return;
    }

    setIsSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (error) {
      Alert.alert(t.errorTitle, getLoginError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoidingView}
      >
        <ScrollView
          contentContainerStyle={[styles.container, { padding: theme.spacing.lg }]}
          keyboardShouldPersistTaps="handled"
        >
          <TopActions showLogout={false} />
          <View style={[styles.card, { backgroundColor: theme.colors.surfaceMuted, borderColor: theme.colors.border }]}>
            <Text style={[styles.eyebrow, { color: theme.colors.primary }]}>CAMPUS PORTAL</Text>
            <Text style={[styles.title, { color: theme.colors.text }]}>{t.welcome}</Text>
            <Text style={[styles.subtitle, { color: theme.colors.mutedText }]}>{t.loginSubtitle}</Text>

            {!hasApiUrl ? (
              <Text style={[styles.configurationError, { color: theme.colors.error }]}>
                {t.apiUrlMissing}
              </Text>
            ) : null}

            <Text style={[styles.label, { color: theme.colors.text }]}>{t.login}</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder={t.loginPlaceholder}
              placeholderTextColor={theme.colors.placeholder}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              editable={!isSubmitting}
              style={[styles.input, { color: theme.colors.text, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceMuted }]}
            />

            <Text style={[styles.label, { color: theme.colors.text }]}>{t.password}</Text>
            <View style={[styles.passwordRow, { borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceMuted }]}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder={t.passwordPlaceholder}
                placeholderTextColor={theme.colors.placeholder}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="current-password"
                textContentType="password"
                editable={!isSubmitting}
                style={[styles.passwordInput, { color: theme.colors.text }]}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPassword ? t.hide : t.show}
                disabled={isSubmitting}
                onPress={() => setShowPassword((visible) => !visible)}
                style={styles.visibilityButton}
              >
                <Text style={[styles.visibilityText, { color: theme.colors.primary }]}>{showPassword ? t.hide : t.show}</Text>
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={isSubmitting || !hasApiUrl}
              onPress={() => { void handleSubmit(); }}
              style={({ pressed }) => [
                styles.submitButton,
                {
                  backgroundColor: pressed ? theme.colors.primaryPressed : theme.colors.primary,
                  opacity: isSubmitting || !hasApiUrl ? 0.6 : 1
                }
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator color={theme.colors.background} />
              ) : (
                <Text style={[styles.submitText, { color: theme.colors.background }]}>{t.loginButton}</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  keyboardAvoidingView: { flex: 1 },
  container: { flexGrow: 1, justifyContent: 'center' },
  card: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    padding: 28,
    borderRadius: 24,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6
  },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 1.6, marginBottom: 14 },
  title: { fontSize: 32, fontWeight: '800', marginBottom: 8 },
  subtitle: { fontSize: 16, marginBottom: 28 },
  configurationError: { fontSize: 14, lineHeight: 20, marginBottom: 8 },
  label: { fontSize: 14, fontWeight: '700', marginBottom: 8, marginTop: 14 },
  input: { height: 54, borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, fontSize: 16 },
  passwordRow: { height: 54, flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1 },
  passwordInput: { flex: 1, height: '100%', paddingHorizontal: 16, fontSize: 16 },
  visibilityButton: { paddingHorizontal: 14, paddingVertical: 10 },
  visibilityText: { fontSize: 13, fontWeight: '700' },
  submitButton: { height: 54, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginTop: 24 },
  submitText: { fontSize: 16, fontWeight: '800' }
});
