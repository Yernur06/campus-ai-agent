import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import TopActions from '../components/TopActions';
import { Button, Card, ListItem, Screen, SectionHeader } from '../components/ui';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import type { MainTabParamList, StudentStackParamList } from '../types/navigation';

type HomeScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<StudentStackParamList, 'MainTabs'>
>;

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const { theme, themeName, language } = useApp();
  const t = translations[language];
  const libraryTitle = t.services[0][0];
  const studentNavigation = navigation.getParent<NativeStackNavigationProp<StudentStackParamList>>();

  return (
    <Screen>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <TopActions showLogout={false} />
      <Card variant="alt" style={styles.hero}>
        <Text style={[theme.typography.caption, { color: theme.colors.accent, fontWeight: '700' }]}>
          {t.portalEyebrow}
        </Text>
        <Text style={[theme.typography.title, { color: theme.colors.text }]}>
          {t.campusHubTitle}
        </Text>
        <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
          {t.campusSubtitle}
        </Text>
      </Card>

      <SectionHeader title={t.homeQuickAccess} />
      <Card>
        <ListItem
          icon="bookshelf"
          title={t.openLibrary}
          subtitle={libraryTitle}
          onPress={() => studentNavigation?.navigate('Details', {
            serviceId: 'library',
            title: libraryTitle
          })}
        />
        <ListItem
          icon="view-grid-outline"
          title={t.homeMoreTitle}
          subtitle={t.homeMoreSubtitle}
          onPress={() => studentNavigation?.navigate('More')}
        />
        <View style={styles.moreAction}>
          <Button
            label={t.moreTitle}
            icon="arrow-right"
            onPress={() => studentNavigation?.navigate('More')}
          />
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { gap: 10 },
  moreAction: { paddingTop: 4 }
});
