import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import TopActions from '../components/TopActions';
import { Button, Card, Screen } from '../components/ui';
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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardAvoidingView}
    >
      <Screen>
        <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
        <TopActions showLogout={false} />
        <Card variant="alt" style={styles.card}>
          <Text style={[theme.typography.caption, { color: theme.colors.accent, fontWeight: '700' }]}>
            {t.portalEyebrow}
          </Text>
          <Text style={[theme.typography.title, { color: theme.colors.text }]}>{t.welcome}</Text>
          <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
            {t.loginSubtitle}
          </Text>

          {!hasApiUrl ? (
            <Text style={[theme.typography.caption, { color: theme.colors.danger }]}>
              {t.apiUrlMissing}
            </Text>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={[theme.typography.caption, styles.label, { color: theme.colors.text }]}>
              {t.login}
            </Text>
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
              style={[styles.input, {
                color: theme.colors.text,
                borderColor: theme.colors.border,
                backgroundColor: theme.colors.surface
              }]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[theme.typography.caption, styles.label, { color: theme.colors.text }]}>
              {t.password}
            </Text>
            <View style={[styles.passwordRow, {
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.surface
            }]}>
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
                hitSlop={8}
                style={styles.visibilityButton}
              >
                <Text style={[theme.typography.caption, { color: theme.colors.primary, fontWeight: '700' }]}>
                  {showPassword ? t.hide : t.show}
                </Text>
              </Pressable>
            </View>
          </View>

          <Button
            label={t.loginButton}
            onPress={() => { void handleSubmit(); }}
            loading={isSubmitting}
            disabled={!hasApiUrl}
          />
        </Card>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardAvoidingView: { flex: 1 },
  card: { width: '100%', maxWidth: 520, alignSelf: 'center' },
  fieldGroup: { gap: 8 },
  label: { fontWeight: '700' },
  input: { minHeight: 52, borderRadius: 12, borderWidth: 1, paddingHorizontal: 16 },
  passwordRow: { minHeight: 52, flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1 },
  passwordInput: { flex: 1, minHeight: 50, paddingHorizontal: 16 },
  visibilityButton: { paddingHorizontal: 14, paddingVertical: 10 }
});
