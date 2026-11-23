import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text } from 'react-native';
import TopActions from '../components/TopActions';
import { Card, ListItem, Screen, SectionHeader } from '../components/ui';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import type { MoreStackParamList } from '../types/navigation';

type MoreScreenProps = NativeStackScreenProps<MoreStackParamList, 'Menu'>;

export default function MoreScreen({ navigation }: MoreScreenProps) {
  const { language, theme } = useApp();
  const t = translations[language];

  return (
    <Screen>
      <TopActions showLogout={false} />
      <SectionHeader title={t.moreTitle} />
      <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
        {t.moreSubtitle}
      </Text>
      <Card variant="alt">
        <ListItem
          icon="newspaper-variant-outline"
          title={t.moreNews}
          onPress={() => navigation.navigate('News')}
        />
        <ListItem
          icon="star-outline"
          title={t.moreFavorites}
          onPress={() => navigation.navigate('Favorites')}
        />
        <ListItem
          icon="view-grid-outline"
          title={t.moreServices}
          onPress={() => navigation.navigate('Services')}
        />
        <ListItem
          icon="calendar-check-outline"
          title={t.moreEventRegistration}
          onPress={() => navigation.navigate('EventRegistration')}
        />
        <ListItem
          icon="calendar-multiselect-outline"
          title={t.moreEvents}
          onPress={() => navigation.navigate('Events')}
        />
      </Card>
    </Screen>
  );
}
