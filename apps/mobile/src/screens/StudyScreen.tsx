import { useCallback, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type {
  NativeStackNavigationProp,
  NativeStackScreenProps
} from '@react-navigation/native-stack';
import TopActions from '../components/TopActions';
import {
  Card,
  Chip,
  EmptyState,
  ErrorState,
  LineChart,
  ListItem,
  Screen,
  SectionHeader,
  SegmentedControl,
  Skeleton,
  StatCard,
  StatusBadge,
  type SegmentOption,
  type StatusVariant
} from '../components/ui';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import { useApiData } from '../hooks/useApiData';
import { getDashboard, getGpa, getGrades } from '../services/studentApi';
import { CurriculumPlanPanel, type StudyMode } from './CurriculumPlanPanel';
import type {
  StudentDashboardResponse,
  StudentGpaResponse,
  StudentGradesResponse
} from '../types/studentApi';
import type { MainTabParamList, StudentStackParamList } from '../types/navigation';

type StudyScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Study'>,
  NativeStackScreenProps<StudentStackParamList, 'MainTabs'>
>;

type StudyData = {
  grades: StudentGradesResponse;
  gpa: StudentGpaResponse;
  dashboard: StudentDashboardResponse;
};

type SemesterOption = {
  id: string;
  number: number;
};

function formatGpa(value: number, language: 'ru' | 'en' | 'kk'): string {
  const locale = { ru: 'ru-RU', en: 'en-US', kk: 'kk-KZ' }[language];
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

function getSemesterOptions(data: StudyData): SemesterOption[] {
  const semesters = new Map<string, SemesterOption>();
  const addSemester = (id: string, number: number) => {
    semesters.set(id, { id, number });
  };

  for (const semester of data.gpa.semesters) {
    addSemester(semester.semesterId, semester.semesterNumber);
  }
  for (const item of data.grades.items) {
    addSemester(item.semesterId, item.semesterNumber);
  }
  if (data.dashboard.currentSemester) {
    addSemester(
      data.dashboard.currentSemester.id,
      data.dashboard.currentSemester.number
    );
  }

  return [...semesters.values()].sort(
    (first, second) => first.number - second.number || first.id.localeCompare(second.id)
  );
}

function StudySkeleton() {
  const { themeName, language } = useApp();
  const t = translations[language];

  return (
    <Screen>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <TopActions showLogout={false} />
      <Skeleton height={44} accessibilityLabel={t.study.loading} />
      <Card><Skeleton height={96} accessibilityLabel={t.study.loading} /></Card>
      <Card><Skeleton height={180} accessibilityLabel={t.study.loading} /></Card>
      <Card><Skeleton height={140} accessibilityLabel={t.study.loading} /></Card>
    </Screen>
  );
}

export default function StudyScreen({ navigation }: StudyScreenProps) {
  const { theme, themeName, language, role } = useApp();
  const t = translations[language];
  const studyText = t.study;
  const [mode, setMode] = useState<StudyMode>('grades');
  const [selectedSemesterId, setSelectedSemesterId] = useState<string | null>(null);
  const fetchStudyData = useCallback(async (): Promise<StudyData> => {
    const [grades, gpa, dashboard] = await Promise.all([
      getGrades(),
      getGpa(),
      getDashboard()
    ]);
    return { grades, gpa, dashboard };
  }, []);
  const { data, status, refresh, isRefreshing } = useApiData(
    fetchStudyData,
    role === 'STUDENT'
  );
  const studentNavigation = navigation.getParent<
    NativeStackNavigationProp<StudentStackParamList>
  >();

  const segments: readonly SegmentOption<StudyMode>[] = [
    { label: studyText.gradesMode, value: 'grades' },
    { label: studyText.gpaMode, value: 'gpa' },
    { label: studyText.planMode, value: 'plan' }
  ];

  const semesterOptions = useMemo(
    () => (data ? getSemesterOptions(data) : []),
    [data]
  );
  const defaultSemesterId = data?.dashboard.currentSemester?.id
    ?? semesterOptions[semesterOptions.length - 1]?.id
    ?? null;
  const effectiveSemesterId = selectedSemesterId
    && semesterOptions.some(({ id }) => id === selectedSemesterId)
    ? selectedSemesterId
    : defaultSemesterId;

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

  if (mode === 'plan') {
    return (
      <CurriculumPlanPanel
        navigation={studentNavigation}
        currentSemesterNumber={data?.dashboard.currentSemester?.number ?? null}
        segments={segments}
        onModeChange={setMode}
        refreshStudyData={refresh}
        isStudyRefreshing={isRefreshing}
      />
    );
  }

  if (!data && status === 'loading') {
    return (
      <Screen refreshing={isRefreshing} onRefresh={() => { void refresh(); }}>
        <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
        <TopActions showLogout={false} />
        <SegmentedControl
          options={segments}
          value={mode}
          onChange={setMode}
          accessibilityLabel={studyText.modeLabel}
        />
        <Card>
          <ListItem
            icon="chart-box-outline"
            title={t.academicProfile.openCardTitle}
            subtitle={t.academicProfile.openCardSubtitle}
            onPress={() => studentNavigation?.navigate('AcademicProfile')}
          />
        </Card>
        <Card><Skeleton height={180} accessibilityLabel={studyText.loading} /></Card>
      </Screen>
    );
  }

  if (!data && status === 'error') {
    return (
      <Screen>
        <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
        <TopActions showLogout={false} />
        <Card>
          <ListItem
            icon="chart-box-outline"
            title={t.academicProfile.openCardTitle}
            subtitle={t.academicProfile.openCardSubtitle}
            onPress={() => studentNavigation?.navigate('AcademicProfile')}
          />
        </Card>
        <ErrorState
          message={studyText.loadError}
          retryLabel={studyText.retry}
          onRetry={() => { void refresh(); }}
        />
      </Screen>
    );
  }

  if (!data) {
    return <StudySkeleton />;
  }

  const semesterGrades = data.grades.items.filter(
    (item) => item.semesterId === effectiveSemesterId
  );
  const activeSemesterGpa = data.gpa.semesters.find(
    (semester) => semester.semesterId === effectiveSemesterId
  );
  const gradeTypes: Record<string, string> = studyText.gradeTypes;
  const gradeStatuses: Record<string, string> = studyText.statuses;
  const statusVariants: Record<string, StatusVariant> = {
    PASSED: 'success',
    FAILED: 'danger',
    IN_PROGRESS: 'info'
  };
  const creditsBySemester = new Map<string, number>();
  for (const item of data.grades.items) {
    if (item.status === 'PASSED') {
      creditsBySemester.set(
        item.semesterId,
        (creditsBySemester.get(item.semesterId) ?? 0) + item.subject.credits
      );
    }
  }

  const trend = data.gpa.trend;
  const currentTrend = trend[trend.length - 1];
  const previousTrend = trend[trend.length - 2];
  const fallingTrend = currentTrend !== undefined
    && previousTrend !== undefined
    && currentTrend.gpa < previousTrend.gpa;
  const failedSubjectsCount = data.grades.items.filter(
    (item) => item.status === 'FAILED'
  ).length;
  const chartData = trend.map((semester) => ({
    label: studyText.semesterShort(semester.semesterNumber),
    value: semester.gpa
  }));

  const gradeContent = (
    <>
      {semesterOptions.length === 0 ? (
        <EmptyState icon="book-open-variant" text={studyText.noSemesters} />
      ) : (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chips}
          >
            {semesterOptions.map((semester) => (
              <Chip
                key={semester.id}
                label={studyText.semesterLabel(semester.number)}
                selected={semester.id === effectiveSemesterId}
                onPress={() => setSelectedSemesterId(semester.id)}
              />
            ))}
          </ScrollView>

          <Card>
            <ListItem
              icon="chart-box-outline"
              title={studyText.semesterSummary}
              subtitle={studyText.creditsEarned(
                creditsBySemester.get(effectiveSemesterId ?? '') ?? 0
              )}
              rightValue={activeSemesterGpa
                ? formatGpa(activeSemesterGpa.gpa, language)
                : studyText.noGpa}
            />
          </Card>

          {semesterGrades.length === 0 ? (
            <EmptyState icon="notebook-outline" text={studyText.noGrades} />
          ) : semesterGrades.map((item) => {
            const finalGrades = item.grades.filter((grade) => grade.type === 'FINAL');
            const finalGrade = finalGrades[finalGrades.length - 1];
            const subtitle = finalGrade
              ? studyText.finalGradeDetails(
                finalGrade.score,
                finalGrade.maxScore,
                finalGrade.letter ?? studyText.noLetterGrade
              )
              : item.grades.length > 0
                ? studyText.currentScores(item.grades.map((grade) => studyText.currentScore(
                  gradeTypes[grade.type] ?? studyText.otherGradeType,
                  grade.score,
                  grade.maxScore
                )).join(studyText.scoreSeparator))
                : studyText.noScores;
            const statusLabel = gradeStatuses[item.status] ?? studyText.unknownStatus;

            return (
              <Card key={item.enrollmentId}>
                <View style={styles.gradeRow}>
                  <View style={styles.gradeItem}>
                    <ListItem
                      icon="book-open-page-variant-outline"
                      title={item.subject.name}
                      subtitle={subtitle}
                      rightValue={studyText.subjectCredits(item.subject.credits)}
                    />
                  </View>
                  <StatusBadge
                    label={statusLabel}
                    variant={statusVariants[item.status] ?? 'neutral'}
                  />
                </View>
              </Card>
            );
          })}
        </>
      )}
    </>
  );

  const gpaContent = (
    <>
      <StatCard
        label={studyText.overallGpa}
        value={formatGpa(data.gpa.overallGpa, language)}
        icon="school-outline"
      />
      <SectionHeader title={studyText.gpaTrendTitle} />
      <Card>
        {chartData.length === 0 ? (
          <EmptyState icon="chart-line" text={studyText.noGpaTrend} />
        ) : (
          <LineChart
            data={chartData}
            accessibilityLabel={studyText.chartAccessibility}
          />
        )}
      </Card>
      <SectionHeader title={studyText.semesterHistory} />
      {data.gpa.semesters.length === 0 ? (
        <EmptyState icon="chart-box-outline" text={studyText.noSemesters} />
      ) : (
        <Card>
          {data.gpa.semesters.map((semester) => (
            <ListItem
              key={semester.semesterId}
              icon="school-outline"
              title={studyText.semesterLabel(semester.semesterNumber)}
              subtitle={studyText.creditsEarned(
                creditsBySemester.get(semester.semesterId) ?? 0
              )}
              rightValue={formatGpa(semester.gpa, language)}
            />
          ))}
        </Card>
      )}
      {fallingTrend || failedSubjectsCount > 0 ? (
        <Card variant="alt">
          <StatusBadge label={studyText.warningTitle} variant="warning" />
          {fallingTrend ? (
            <Text style={[theme.typography.body, { color: theme.colors.text }]}>
              {studyText.fallingTrend}
            </Text>
          ) : null}
          {failedSubjectsCount > 0 ? (
            <Text style={[theme.typography.body, { color: theme.colors.text }]}>
              {studyText.failedSubjects(failedSubjectsCount)}
            </Text>
          ) : null}
        </Card>
      ) : null}
    </>
  );

  return (
    <Screen refreshing={isRefreshing} onRefresh={() => { void refresh(); }}>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <TopActions showLogout={false} />
      <SegmentedControl
        options={segments}
        value={mode}
        onChange={setMode}
        accessibilityLabel={studyText.modeLabel}
      />
      {status === 'error' ? (
        <ErrorState
          message={studyText.loadError}
          retryLabel={studyText.retry}
          onRetry={() => { void refresh(); }}
        />
      ) : null}
      {mode === 'grades' ? gradeContent : null}
      {mode === 'gpa' ? gpaContent : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  gradeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  gradeItem: { flex: 1 }
});
