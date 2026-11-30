import type { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  Main: undefined;
};

export type StudentStackParamList = {
  MainTabs: undefined;
  More: NavigatorScreenParams<MoreStackParamList> | undefined;
  Details: { serviceId: string; title: string };
  AcademicProfile: undefined;
  DesignPreview: undefined;
};

export type MoreStackParamList = {
  Menu: undefined;
  News: undefined;
  Favorites: undefined;
  Services: undefined;
  EventRegistration: undefined;
  Events: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Schedule: undefined;
  Study: undefined;
  CampusAI:
    | {
        initialMessage?: string;
        initialMessageId?: string;
      }
    | undefined;
  Profile: undefined;
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
