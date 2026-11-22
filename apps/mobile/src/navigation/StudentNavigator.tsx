import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DetailsScreen from '../screens/DetailsScreen';
import DesignPreviewScreen from '../screens/DesignPreviewScreen';
import AcademicProfileScreen from '../screens/AcademicProfileScreen';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import type { StudentStackParamList } from '../types/navigation';
import MainTabs from './MainTabs';
import MoreNavigator from './MoreNavigator';

const Stack = createNativeStackNavigator<StudentStackParamList>();

export default function StudentNavigator() {
  const { theme, language } = useApp();
  const t = translations[language];

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MainTabs" component={MainTabs} />
      <Stack.Screen name="More" component={MoreNavigator} />
      <Stack.Screen
        name="AcademicProfile"
        component={AcademicProfileScreen}
        options={{
          headerShown: true,
          title: t.academicProfile.title,
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.text,
          headerTitleStyle: theme.typography.subtitle
        }}
      />
      <Stack.Screen
        name="Details"
        component={DetailsScreen}
        options={({ route }) => ({
          headerShown: true,
          title: route.params.title,
          headerStyle: { backgroundColor: theme.colors.surface },
          headerTintColor: theme.colors.text,
          headerTitleStyle: { color: theme.colors.text }
        })}
      />
      {__DEV__ ? (
        <Stack.Screen
          name="DesignPreview"
          component={DesignPreviewScreen}
          options={{
            headerShown: true,
            title: t.designPreview.title,
            headerStyle: { backgroundColor: theme.colors.surface },
            headerTintColor: theme.colors.text,
            headerTitleStyle: theme.typography.subtitle
          }}
        />
      ) : null}
    </Stack.Navigator>
  );
}
