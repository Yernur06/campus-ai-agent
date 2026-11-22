import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import TopActions from '../components/TopActions';
import {
  BarChart,
  Card,
  EmptyState,
  ErrorState,
  ListItem,
  Screen,
  SectionHeader,
  Skeleton,
  StatCard,
  StatusBadge,
  type StatusVariant
} from '../components/ui';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import { useApiData } from '../hooks/useApiData';
import { getAcademicProfile } from '../services/studentApi';
import type { StudentAcademicProfileResponse } from '../types/studentApi';

type SemesterHistory = StudentAcademicProfileResponse['semesterHistory'][number];
type AcademicSubject = SemesterHistory['subjects'][number];
type SubjectEntry = {
  key: string;
  semesterNumber: number;
  subject: AcademicSubject;
};

const SUBJECT_STATUS_VARIANTS: Record<string, StatusVariant> = {
  PASSED: 'success',
  FAILED: 'danger',
  IN_PROGRESS: 'info'
};

function formatGpa(value: number, language: 'ru' | 'en' | 'kk'): string {
  const locale = { ru: 'ru-RU', en: 'en-US', kk: 'kk-KZ' }[language];
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

function getSubjectEntries(
  semesterHistory: StudentAcademicProfileResponse['semesterHistory']
): SubjectEntry[] {
  return semesterHistory.flatMap((semester) =>
    semester.subjects.map((subject) => ({
      key: `${semester.semesterId}-${subject.subjectId}`,
      semesterNumber: semester.semesterNumber,
      subject
    }))
  );
}

function AcademicProfileSkeleton() {
  const { themeName, language } = useApp();
  const t = translations[language].academicProfile;

  return (
    <Screen>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <TopActions showLogout={false} />
      <View style={styles.statsGrid}>
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index}><Skeleton height={104} accessibilityLabel={t.loading} /></Card>
        ))}
      </View>
      <Card><Skeleton height={220} accessibilityLabel={t.loading} /></Card>
      <Card><Skeleton height={160} accessibilityLabel={t.loading} /></Card>
    </Screen>
  );
}

export default function AcademicProfileScreen() {
  const { theme, themeName, language, role } = useApp();
  const t = translations[language];
  const text = t.academicProfile;
  const [expandedSemesters, setExpandedSemesters] = useState<Set<string> | null>(null);
  const fetchAcademicProfile = useCallback(() => getAcademicProfile(), []);
  const {
    data,
    status,
    refresh,
    isRefreshing
  } = useApiData<StudentAcademicProfileResponse>(
    fetchAcademicProfile,
    role === 'STUDENT'
  );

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
    return <AcademicProfileSkeleton />;
  }

  if (!data && status === 'error') {
    return (
      <Screen>
        <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
        <TopActions showLogout={false} />
        <ErrorState
          message={text.loadError}
          retryLabel={text.retry}
          onRetry={() => { void refresh(); }}
        />
      </Screen>
    );
  }

  if (!data) {
    return <AcademicProfileSkeleton />;
  }

  const subjectEntries = getSubjectEntries(data.semesterHistory);
  const passedSubjects = subjectEntries.filter(
    ({ subject }) => subject.status === 'PASSED'
  );
  const notPassedSubjects = subjectEntries.filter(
    ({ subject }) => subject.status !== 'PASSED'
  );
  const latestSemesterId = data.semesterHistory[data.semesterHistory.length - 1]?.semesterId;
  const initialExpandedSemesters = latestSemesterId ? [latestSemesterId] : [];
  const activeExpandedSemesters = expandedSemesters ?? new Set(initialExpandedSemesters);
  const statusLabels: Record<string, string> = t.study.statuses;
  const gradeTypeLabels: Record<string, string> = t.study.gradeTypes;
  const debtCredits = new Map<string, number>();
  for (const semester of data.semesterHistory) {
    for (const subject of semester.subjects) {
      debtCredits.set(subject.subjectId, subject.credits);
    }
  }
  const chartData = data.semesterHistory.map((semester) => ({
    label: text.semesterLabel(semester.semesterNumber),
    value: semester.gpa
  }));

  const toggleSemester = (semesterId: string): void => {
    setExpandedSemesters((current) => {
      const next = new Set(current ?? initialExpandedSemesters);
      if (next.has(semesterId)) {
        next.delete(semesterId);
      } else {
        next.add(semesterId);
      }
      return next;
    });
  };

  const renderSubject = (entry: SubjectEntry) => {
    const { subject } = entry;
    const grades = subject.grades.length > 0
      ? text.subjectGrades(subject.grades.map((grade) => {
        const type = gradeTypeLabels[grade.type] ?? t.study.otherGradeType;
        const result = text.gradeResult(grade.score, grade.maxScore, grade.letter);
        return text.subjectGrade(type, result);
      }).join(t.study.scoreSeparator))
      : text.noGrades;
    const statusLabel = statusLabels[subject.status] ?? t.study.unknownStatus;

    return (
      <View key={entry.key} style={styles.subjectRow}>
        <View style={styles.subjectItem}>
          <ListItem
            icon="book-open-page-variant-outline"
            title={subject.name}
            subtitle={text.subjectSubtitle(subject.code, grades)}
            rightValue={t.study.subjectCredits(subject.credits)}
          />
        </View>
        <StatusBadge
          label={statusLabel}
          variant={SUBJECT_STATUS_VARIANTS[subject.status] ?? 'neutral'}
        />
      </View>
    );
  };

  return (
    <Screen refreshing={isRefreshing} onRefresh={() => { void refresh(); }}>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <TopActions showLogout={false} />
      {status === 'error' ? (
        <ErrorState
          message={text.loadError}
          retryLabel={text.retry}
          onRetry={() => { void refresh(); }}
        />
      ) : null}

      <View style={styles.statsGrid}>
        <StatCard
          label={text.stats.overallGpa}
          value={formatGpa(data.overallGpa, language)}
          icon="school-outline"
        />
        <StatCard
          label={text.stats.rating}
          value={text.ratingPosition(data.rating.rank, data.rating.total)}
          icon="medal-outline"
        />
        <StatCard
          label={text.stats.earnedCredits}
          value={String(data.curriculumProgress.earnedCredits)}
          icon="book-check-outline"
        />
        <StatCard
          label={text.stats.completion}
          value={text.completionPercent(data.curriculumProgress.percent)}
          icon="progress-check"
        />
      </View>

      <SectionHeader title={text.semesterHistory} />
      {data.semesterHistory.length === 0 ? (
        <EmptyState icon="calendar-blank-outline" text={text.emptySemesters} />
      ) : data.semesterHistory.map((semester) => {
        const expanded = activeExpandedSemesters.has(semester.semesterId);
        const semesterEntries = semester.subjects.map((subject) => ({
          key: `${semester.semesterId}-${subject.subjectId}`,
          semesterNumber: semester.semesterNumber,
          subject
        }));
        return (
          <Card key={semester.semesterId} padding="md">
            <ListItem
              icon="calendar-month-outline"
              title={text.semesterLabel(semester.semesterNumber)}
              subtitle={text.semesterCredits(
                semester.subjects.reduce(
                  (credits, subject) => credits + (
                    subject.status === 'PASSED' ? subject.credits : 0
                  ),
                  0
                )
              )}
              rightValue={formatGpa(semester.gpa, language)}
              selected={expanded}
              onPress={() => toggleSemester(semester.semesterId)}
            />
            {expanded ? (
              <>
                <SectionHeader title={text.subjects} />
                {semesterEntries.length === 0 ? (
                  <EmptyState icon="book-open-variant" text={text.noGrades} />
                ) : (
                  <Card>
                    {semesterEntries.map(renderSubject)}
                  </Card>
                )}
              </>
            ) : null}
          </Card>
        );
      })}

      <SectionHeader title={text.passed(passedSubjects.length)} />
      {passedSubjects.length === 0 ? (
        <EmptyState icon="check-circle-outline" text={text.noPassedSubjects} />
      ) : (
        <Card>{passedSubjects.map(renderSubject)}</Card>
      )}

      <SectionHeader title={text.notPassed(notPassedSubjects.length)} />
      {notPassedSubjects.length === 0 ? (
        <EmptyState icon="check-circle-outline" text={text.noNotPassedSubjects} />
      ) : (
        <Card>{notPassedSubjects.map(renderSubject)}</Card>
      )}

      <SectionHeader title={text.debtsTitle} />
      {data.academicDebts.length === 0 ? (
        <Card variant="alt" style={{ borderColor: theme.colors.success }}>
          <StatusBadge label={text.noDebtsTitle} variant="success" />
          <EmptyState
            icon="check-circle-outline"
            text={text.noDebtsMessage}
          />
        </Card>
      ) : (
        <Card variant="alt" style={{ borderColor: theme.colors.danger }}>
          {data.academicDebts.map((debt) => (
            <View key={debt.subjectId} style={styles.subjectRow}>
              <View style={styles.subjectItem}>
                <ListItem
                  icon="alert-circle-outline"
                  title={debt.name}
                  subtitle={debt.code}
                  rightValue={debtCredits.has(debt.subjectId)
                    ? text.debtCredits(debtCredits.get(debt.subjectId) ?? 0)
                    : text.debtCreditsUnavailable}
                />
              </View>
              <StatusBadge label={text.debtStatus} variant="danger" />
            </View>
          ))}
        </Card>
      )}

      <SectionHeader title={text.chartTitle} />
      <Card>
        {chartData.length === 0 ? (
          <EmptyState icon="chart-bar" text={text.emptySemesters} />
        ) : (
          <BarChart
            data={chartData}
            accessibilityLabel={text.chartAccessibility}
          />
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  subjectRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subjectItem: { flex: 1 }
});
