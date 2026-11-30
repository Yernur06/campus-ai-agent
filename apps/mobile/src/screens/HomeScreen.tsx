import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import TopActions from '../components/TopActions';
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  ErrorState,
  ListItem,
  Screen,
  SectionHeader,
  Skeleton,
  StatCard,
  StatusBadge
} from '../components/ui';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import { useApiData } from '../hooks/useApiData';
import { getDashboard, getProfile } from '../services/studentApi';
import type { StudentDashboardResponse, StudentProfileResponse } from '../types/studentApi';
import type { MainTabParamList, MoreStackParamList, StudentStackParamList } from '../types/navigation';

type HomeScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Home'>,
  NativeStackScreenProps<StudentStackParamList, 'MainTabs'>
>;

type DashboardData = {
  dashboard: StudentDashboardResponse;
  profile: StudentProfileResponse;
};

function getFirstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? '';
}

function formatGpa(value: number, language: 'ru' | 'en' | 'kk'): string {
  const locale = { ru: 'ru-RU', en: 'en-US', kk: 'kk-KZ' }[language];
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

function DashboardSkeleton() {
  const { themeName, language } = useApp();
  const t = translations[language];

  return (
    <Screen>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <TopActions showLogout={false} />
      <Card variant="alt">
        <View style={styles.heroRow}>
          <Skeleton width={64} height={64} rounded accessibilityLabel={t.dashboard.loading} />
          <View style={styles.heroCopy}>
            <Skeleton width="45%" accessibilityLabel={t.dashboard.loading} />
            <Skeleton width="78%" height={26} accessibilityLabel={t.dashboard.loading} />
          </View>
        </View>
      </Card>
      <View style={styles.statsGrid}>
        {Object.values(t.dashboard.stats).map((label) => (
          <Skeleton key={label} height={112} width="48%" accessibilityLabel={t.dashboard.loading} />
        ))}
      </View>
      <Card><Skeleton height={150} accessibilityLabel={t.dashboard.loading} /></Card>
      <Card><Skeleton height={120} accessibilityLabel={t.dashboard.loading} /></Card>
    </Screen>
  );
}

export default function HomeScreen({ navigation }: HomeScreenProps) {
  const { theme, themeName, language, role } = useApp();
  const t = translations[language];
  const [aiQuestion, setAiQuestion] = useState('');
  const studentNavigation = navigation.getParent<NativeStackNavigationProp<StudentStackParamList>>();
  const fetchDashboard = useCallback(async (): Promise<DashboardData> => {
    const [dashboard, profile] = await Promise.all([getDashboard(), getProfile()]);
    return { dashboard, profile };
  }, []);
  const { data, status, error, refresh, isRefreshing } = useApiData(
    fetchDashboard,
    role === 'STUDENT'
  );

  const openMore = (screen: keyof MoreStackParamList) => {
    studentNavigation?.navigate('More', { screen });
  };

  const openAiWithQuestion = () => {
    const message = aiQuestion.trim();
    if (!message) return;

    navigation.navigate('CampusAI', {
      initialMessage: message,
      initialMessageId: String(Date.now())
    });
    setAiQuestion('');
  };

  if (role !== 'STUDENT') {
    return (
      <Screen>
        <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
        <TopActions showLogout={false} />
        <EmptyState
          icon="school-outline"
          text={t.dashboard.studentOnlyMessage}
          accessibilityLabel={t.dashboard.studentOnlyMessage}
        />
      </Screen>
    );
  }

  if (!data && status === 'loading') {
    return <DashboardSkeleton />;
  }

  if (!data && status === 'error') {
    return (
      <Screen>
        <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
        <TopActions showLogout={false} />
        <ErrorState
          message={t.dashboard.loadError}
          retryLabel={t.dashboard.retry}
          onRetry={() => { void refresh(); }}
        />
      </Screen>
    );
  }

  if (!data) {
    return <DashboardSkeleton />;
  }

  const { dashboard, profile } = data;
  const firstName = getFirstName(profile.fullName) || t.dashboard.defaultName;
  const lessonTypes: Record<string, string> = t.dashboard.lessonTypes;
  const priorities: Record<string, string> = t.dashboard.priorities;
  const debtCount = dashboard.academicDebtsCount;

  return (
    <Screen refreshing={isRefreshing} onRefresh={() => { void refresh(); }}>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <TopActions showLogout={false} />
      {status === 'error' ? (
        <ErrorState
          message={t.dashboard.loadError}
          retryLabel={t.dashboard.retry}
          onRetry={() => { void refresh(); }}
        />
      ) : null}

      <Card variant="alt">
        <View style={styles.heroRow}>
          <Avatar
            name={profile.fullName}
            photoUri={profile.photoUrl}
            size={64}
            accessibilityLabel={t.dashboard.avatarLabel(firstName)}
          />
          <View style={styles.heroCopy}>
            <Text style={[theme.typography.caption, { color: theme.colors.accent }]}>
              {t.portalEyebrow}
            </Text>
            <Text style={[theme.typography.title, { color: theme.colors.text }]}>
              {t.dashboard.greeting(firstName)}
            </Text>
          </View>
        </View>
      </Card>

      <View style={styles.statsGrid}>
        <StatCard
          label={t.dashboard.stats.gpa}
          value={formatGpa(dashboard.gpa, language)}
          icon="school-outline"
          accessibilityLabel={`${t.dashboard.stats.gpa}: ${formatGpa(dashboard.gpa, language)}`}
        />
        <StatCard
          label={t.dashboard.stats.currentSemester}
          value={dashboard.currentSemester
            ? String(dashboard.currentSemester.number)
            : t.dashboard.noCurrentSemester}
          icon="calendar-month-outline"
        />
        <StatCard
          label={t.dashboard.stats.earnedCredits}
          value={String(dashboard.earnedCredits)}
          icon="book-check-outline"
        />
        <StatCard
          label={t.dashboard.stats.academicDebts}
          value={String(debtCount)}
          icon="alert-circle-outline"
        />
      </View>
      {debtCount > 0 ? (
        <StatusBadge label={t.dashboard.debtsWarning(debtCount)} variant="warning" />
      ) : null}

      <Card variant="alt" padding="md">
        <Text style={[theme.typography.subtitle, { color: theme.colors.text }]}>
          {t.homeAi.title}
        </Text>
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
          {t.homeAi.subtitle}
        </Text>
        <View style={styles.aiPromptRow}>
          <TextInput
            value={aiQuestion}
            onChangeText={setAiQuestion}
            placeholder={t.homeAi.placeholder}
            placeholderTextColor={theme.colors.placeholder}
            maxLength={1000}
            returnKeyType="send"
            onSubmitEditing={openAiWithQuestion}
            accessibilityLabel={t.homeAi.placeholder}
            style={[
              styles.aiPromptInput,
              {
                color: theme.colors.text,
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radius.md
              }
            ]}
          />
          <Button
            label={t.homeAi.openButton}
            icon="send"
            disabled={!aiQuestion.trim()}
            onPress={openAiWithQuestion}
          />
        </View>
      </Card>

      <SectionHeader title={t.dashboard.nextLessons} />
      <Card>
        {dashboard.nextLessons.length === 0 ? (
          <EmptyState icon="calendar-blank-outline" text={t.dashboard.emptyLessons} />
        ) : dashboard.nextLessons.slice(0, 3).map(({ lesson }) => (
          <ListItem
            key={lesson.id}
            icon="book-open-page-variant-outline"
            title={lesson.subject.name}
            subtitle={t.dashboard.lessonDetails(
              t.dashboard.classroom(lesson.classroom.building, lesson.classroom.roomNumber),
              lessonTypes[lesson.lessonType] ?? t.dashboard.unknownLessonType
            )}
            rightValue={t.dashboard.timeRange(lesson.startTime, lesson.endTime)}
          />
        ))}
      </Card>

      <SectionHeader title={t.dashboard.importantNotifications} />
      <Card>
        {dashboard.importantUnreadNotifications.length === 0 ? (
          <EmptyState icon="bell-check-outline" text={t.dashboard.emptyNotifications} />
        ) : dashboard.importantUnreadNotifications.map((notification) => (
          <ListItem
            key={notification.id}
            icon="bell-outline"
            title={notification.title}
            subtitle={notification.body}
            rightValue={priorities[notification.priority] ?? t.dashboard.priorities.NORMAL}
          />
        ))}
      </Card>

      <SectionHeader title={t.moreTitle} />
      <Card>
        <ListItem
          icon="newspaper-variant-outline"
          title={t.moreNews}
          onPress={() => openMore('News')}
        />
        <ListItem
          icon="star-outline"
          title={t.moreFavorites}
          onPress={() => openMore('Favorites')}
        />
        <ListItem
          icon="calendar-check-outline"
          title={t.moreEventRegistration}
          onPress={() => openMore('EventRegistration')}
        />
        <ListItem
          icon="calendar-multiselect-outline"
          title={t.moreEvents}
          onPress={() => openMore('Events')}
        />
        <ListItem
          icon="view-grid-outline"
          title={t.moreServices}
          onPress={() => openMore('Services')}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroCopy: { flex: 1, gap: 6 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  aiPromptRow: { gap: 10 },
  aiPromptInput: {
    minHeight: 48,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 15
  }
});
