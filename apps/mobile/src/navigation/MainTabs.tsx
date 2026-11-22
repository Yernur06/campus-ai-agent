import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import ComingSoonScreens from '../screens/ComingSoonScreens';
import HomeScreen from '../screens/HomeScreen';
import ProfileScreen from '../screens/ProfileScreen';
import ScheduleScreen from '../screens/ScheduleScreen';
import StudyScreen from '../screens/StudyScreen';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import type { MainTabParamList } from '../types/navigation';

const Tab = createBottomTabNavigator<MainTabParamList>();
type TabIconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const tabIcons: Record<keyof MainTabParamList, TabIconName> = {
  Home: 'home-variant-outline',
  Schedule: 'calendar-month-outline',
  Study: 'school-outline',
  CampusAI: 'brain',
  Profile: 'account-outline'
};

export function MainTabs() {
  const { theme, language } = useApp();
  const t = translations[language];

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          height: 68,
          paddingTop: theme.spacing.xs,
          paddingBottom: theme.spacing.xs
        },
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarLabelStyle: {
          fontSize: theme.typography.caption.fontSize - 1,
          fontWeight: '600'
        },
        tabBarIcon: ({ color, size }) => (
          <MaterialCommunityIcons name={tabIcons[route.name]} size={size} color={color} />
        )
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: t.tabHome }} />
      <Tab.Screen name="Schedule" component={ScheduleScreen} options={{ title: t.tabSchedule }} />
      <Tab.Screen name="Study" component={StudyScreen} options={{ title: t.tabStudy }} />
      <Tab.Screen name="CampusAI" component={ComingSoonScreens.CampusAI} options={{ title: t.tabCampusAI }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: t.tabProfile }} />
    </Tab.Navigator>
  );
}

export default MainTabs;
