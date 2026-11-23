import { createNativeStackNavigator } from '@react-navigation/native-stack';
import EventRegistrationScreen from '../screens/EventRegistrationScreen';
import EventsScreen from '../screens/EventsScreen';
import FavoritesScreen from '../screens/FavoritesScreen';
import MoreScreen from '../screens/MoreScreen';
import NewsScreen from '../screens/NewsScreen';
import ServicesScreen from '../screens/ServicesScreen';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import type { MoreStackParamList } from '../types/navigation';

const Stack = createNativeStackNavigator<MoreStackParamList>();

export default function MoreNavigator() {
  const { theme, language } = useApp();
  const t = translations[language];

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.colors.surface },
        headerTintColor: theme.colors.text,
        headerTitleStyle: theme.typography.subtitle,
        headerBackTitle: t.back
      }}
    >
      <Stack.Screen name="Menu" component={MoreScreen} options={{ headerShown: false }} />
      <Stack.Screen name="News" component={NewsScreen} options={{ title: t.moreNews }} />
      <Stack.Screen name="Favorites" component={FavoritesScreen} options={{ title: t.moreFavorites }} />
      <Stack.Screen name="Services" component={ServicesScreen} options={{ title: t.moreServices }} />
      <Stack.Screen
        name="EventRegistration"
        component={EventRegistrationScreen}
        options={{ title: t.moreEventRegistration }}
      />
      <Stack.Screen name="Events" component={EventsScreen} options={{ title: t.events.title }} />
    </Stack.Navigator>
  );
}
