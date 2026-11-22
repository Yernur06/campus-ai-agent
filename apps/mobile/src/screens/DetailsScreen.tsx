import { StatusBar } from 'expo-status-bar';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import { Button, Card, Screen } from '../components/ui';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import type { StudentStackParamList } from '../types/navigation';

type DetailsScreenProps = NativeStackScreenProps<StudentStackParamList, 'Details'>;

export default function DetailsScreen({ route, navigation }: DetailsScreenProps) {
  const { theme, themeName, language } = useApp();
  const t = translations[language];
  const { serviceId, title } = route.params;

  return (
    <Screen scrollable={false}>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <Card>
        <Text style={[theme.typography.title, { color: theme.colors.text }]}>{title}</Text>
        <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
          {t.serviceIdLabel}: {serviceId}
        </Text>
        <Button label={t.back} onPress={() => navigation.goBack()} variant="secondary" />
      </Card>
    </Screen>
  );
}
