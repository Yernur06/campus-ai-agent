import { useCallback, useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import TopActions from '../components/TopActions';
import {
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Screen,
  SectionHeader,
  SegmentedControl,
  Skeleton,
  StatusBadge,
  type SegmentOption,
  type StatusVariant
} from '../components/ui';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import { useApiData } from '../hooks/useApiData';
import { getFreeWindows, getSchedule } from '../services/studentApi';
import type { StudentScheduleLesson } from '../types/studentApi';

type ScheduleMode = 'day' | 'week';

function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getLocalWeek(date: Date): Array<{ key: string; date: Date }> {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const daysSinceMonday = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - daysSinceMonday);

  return Array.from({ length: 7 }, (_, index) => {
    const current = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    return { key: toLocalDateString(current), date: current };
  });
}

function getLocalTimeString(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function getLessonFlags(
  lessons: StudentScheduleLesson[],
  date: string,
  today: string,
  currentTime: string
): { currentLessonId: string | null; nextLessonId: string | null } {
  const upcoming = lessons.filter((lesson) => lesson.status !== 'CANCELLED');
  const currentLesson = date === today
    ? upcoming.find((lesson) => lesson.startTime <= currentTime && lesson.endTime > currentTime)
    : undefined;
  const nextLesson = date > today
    ? upcoming[0]
    : date === today
      ? upcoming.find((lesson) => lesson.id !== currentLesson?.id && lesson.startTime > currentTime)
      : undefined;

  return {
    currentLessonId: currentLesson?.id ?? null,
    nextLessonId: nextLesson?.id ?? null
  };
}

function getStatusLabel(
  status: StudentScheduleLesson['status'],
  labels: { cancelled: string; changed: string }
): string | null {
  if (status === 'CANCELLED') {
    return labels.cancelled;
  }
  if (status === 'CHANGED') {
    return labels.changed;
  }
  return null;
}

export default function ScheduleScreen() {
  const { theme, themeName, language, role } = useApp();
  const t = translations[language];
  const locale = { ru: 'ru-RU', en: 'en-US', kk: 'kk-KZ' }[language];
  const today = toLocalDateString(new Date());
  const week = useMemo(() => getLocalWeek(new Date()), [today]);
  const weekStart = week[0]?.key ?? today;
  const weekEnd = week[6]?.key ?? today;
  const [mode, setMode] = useState<ScheduleMode>('day');
  const [selectedDate, setSelectedDate] = useState(today);

  useEffect(() => {
    if (!week.some(({ key }) => key === selectedDate)) {
      setSelectedDate(today);
    }
  }, [selectedDate, today, week]);

  const fetchSchedule = useCallback(
    () => getSchedule(weekStart, weekEnd),
    [weekEnd, weekStart]
  );
  const fetchFreeWindows = useCallback(
    () => getFreeWindows(selectedDate),
    [selectedDate]
  );
  const scheduleData = useApiData(fetchSchedule, role === 'STUDENT');
  const freeWindowsData = useApiData(
    fetchFreeWindows,
    role === 'STUDENT' && mode === 'day'
  );
  const refresh = useCallback(async (): Promise<void> => {
    await Promise.all([scheduleData.refresh(), freeWindowsData.refresh()]);
  }, [freeWindowsData.refresh, scheduleData.refresh]);

  const segments: readonly SegmentOption<ScheduleMode>[] = [
    { label: t.schedule.dayMode, value: 'day' },
    { label: t.schedule.weekMode, value: 'week' }
  ];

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

  if (!scheduleData.data && scheduleData.status === 'loading') {
    return (
      <Screen refreshing={scheduleData.isRefreshing} onRefresh={() => { void refresh(); }}>
        <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
        <TopActions showLogout={false} />
        <SegmentedControl
          options={segments}
          value={mode}
          onChange={setMode}
          accessibilityLabel={t.schedule.modeLabel}
        />
        <Card><Skeleton height={180} accessibilityLabel={t.schedule.loading} /></Card>
        <Card><Skeleton height={120} accessibilityLabel={t.schedule.loading} /></Card>
      </Screen>
    );
  }

  if (!scheduleData.data && scheduleData.status === 'error') {
    return (
      <Screen>
        <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
        <TopActions showLogout={false} />
        <ErrorState
          message={t.schedule.loadError}
          retryLabel={t.schedule.retry}
          onRetry={() => { void refresh(); }}
        />
      </Screen>
    );
  }

  const occurrences = scheduleData.data ?? [];
  const selectedOccurrences = occurrences.filter(({ date }) => date === selectedDate);
  const selectedLessons = selectedOccurrences.map(({ lesson }) => lesson);
  const now = new Date();
  const currentTime = getLocalTimeString(now);
  const selectedLessonFlags = getLessonFlags(selectedLessons, selectedDate, today, currentTime);
  const currentWeekOccurrence = occurrences.find(({ date, lesson }) =>
    date === today
    && lesson.status !== 'CANCELLED'
    && lesson.startTime <= currentTime
    && lesson.endTime > currentTime
  );
  const nextWeekOccurrence = occurrences.find(({ date, lesson }) =>
    lesson.status !== 'CANCELLED'
    && (date > today || (date === today && lesson.startTime > currentTime))
  );
  const lessonTypes: Record<string, string> = t.schedule.lessonTypes;

  const renderLesson = (
    lesson: StudentScheduleLesson,
    flags: { currentLessonId: string | null; nextLessonId: string | null }
  ) => {
    const isCurrent = lesson.id === flags.currentLessonId;
    const isNext = lesson.id === flags.nextLessonId;
    const isCancelled = lesson.status === 'CANCELLED';
    const statusLabel = getStatusLabel(lesson.status, {
      cancelled: t.schedule.cancelled,
      changed: t.schedule.changed
    });
    const statusVariant: StatusVariant = isCancelled
      ? 'danger'
      : lesson.status === 'CHANGED'
        ? 'warning'
        : 'neutral';
    const borderColor = isCurrent
      ? theme.colors.accent
      : isCancelled
        ? theme.colors.danger
        : lesson.status === 'CHANGED'
          ? theme.colors.warning
          : theme.colors.border;

    return (
      <Card
        key={lesson.id}
        style={[
          styles.lessonCard,
          {
            borderColor,
            borderWidth: isCurrent ? 2 : 1,
            opacity: isCancelled ? 0.68 : 1
          }
        ]}
      >
        <View style={styles.lessonHeading}>
          <Text
            style={[
              theme.typography.subtitle,
              styles.lessonTitle,
              {
                color: theme.colors.text,
                textDecorationLine: isCancelled ? 'line-through' : 'none'
              }
            ]}
          >
            {lesson.subject.name}
          </Text>
          <Text style={[theme.typography.body, { color: theme.colors.text }]}>
            {t.schedule.timeRange(lesson.startTime, lesson.endTime)}
          </Text>
        </View>
        <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
          {lesson.teacher.fullName}
        </Text>
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
          {t.schedule.classroom(lesson.classroom.building, lesson.classroom.roomNumber)}
        </Text>
        <View style={styles.badges}>
          <StatusBadge
            label={lessonTypes[lesson.lessonType] ?? t.schedule.unknownLessonType}
            variant="info"
          />
          {statusLabel ? <StatusBadge label={statusLabel} variant={statusVariant} /> : null}
          {isCurrent ? <StatusBadge label={t.schedule.running} variant="success" /> : null}
          {isNext ? <StatusBadge label={t.schedule.next} variant="info" /> : null}
        </View>
      </Card>
    );
  };

  const freeWindowResponse = freeWindowsData.data?.date === selectedDate
    ? freeWindowsData.data
    : null;
  const loading = scheduleData.isRefreshing || freeWindowsData.isRefreshing;

  return (
    <Screen refreshing={loading} onRefresh={() => { void refresh(); }}>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <TopActions showLogout={false} />
      <SegmentedControl
        options={segments}
        value={mode}
        onChange={setMode}
        accessibilityLabel={t.schedule.modeLabel}
      />
      {scheduleData.status === 'error' ? (
        <ErrorState
          message={t.schedule.loadError}
          retryLabel={t.schedule.retry}
          onRetry={() => { void refresh(); }}
        />
      ) : null}

      {mode === 'day' ? (
        <>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.dayChips}
          >
            {week.map(({ key, date }) => (
              <Chip
                key={key}
                label={new Intl.DateTimeFormat(locale, {
                  weekday: 'short',
                  day: 'numeric'
                }).format(date)}
                selected={key === selectedDate}
                onPress={() => setSelectedDate(key)}
              />
            ))}
          </ScrollView>

          <SectionHeader title={t.schedule.dayMode} />
          {selectedLessons.length === 0 ? (
            <EmptyState icon="calendar-blank-outline" text={t.schedule.noLessons} />
          ) : selectedLessons.map((lesson) => renderLesson(lesson, selectedLessonFlags))}

          <SectionHeader title={t.schedule.freeWindows} />
          {freeWindowsData.status === 'error' ? (
            <ErrorState
              message={t.schedule.loadError}
              retryLabel={t.schedule.retry}
              onRetry={() => { void freeWindowsData.refresh(); }}
            />
          ) : (freeWindowsData.status === 'loading' || freeWindowsData.isRefreshing)
            && !freeWindowResponse ? (
            <Card><Skeleton height={72} accessibilityLabel={t.schedule.loading} /></Card>
          ) : freeWindowResponse?.windows.length ? (
            <Card>
              {freeWindowResponse.windows.map((window) => (
                <View
                  key={`${window.startTime}-${window.endTime}`}
                  style={styles.freeWindowRow}
                >
                  <MaterialCommunityIcons
                    name="clock-outline"
                    size={22}
                    color={theme.colors.accent}
                  />
                  <View style={styles.freeWindowText}>
                    <Text style={[theme.typography.body, { color: theme.colors.text }]}>
                      {t.schedule.timeRange(window.startTime, window.endTime)}
                    </Text>
                    <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                      {t.schedule.freeWindowDuration(window.durationMinutes)}
                    </Text>
                  </View>
                </View>
              ))}
            </Card>
          ) : (
            <EmptyState icon="clock-outline" text={t.schedule.noFreeWindows} />
          )}
        </>
      ) : (
        <>
          {occurrences.length === 0 ? (
            <EmptyState icon="calendar-blank-outline" text={t.schedule.noWeekLessons} />
          ) : week.map(({ key, date }) => {
            const lessons = occurrences
              .filter((occurrence) => occurrence.date === key)
              .map((occurrence) => occurrence.lesson);
            if (lessons.length === 0) {
              return null;
            }

            const flags = {
              currentLessonId: currentWeekOccurrence?.date === key
                ? currentWeekOccurrence.lesson.id
                : null,
              nextLessonId: nextWeekOccurrence?.date === key
                ? nextWeekOccurrence.lesson.id
                : null
            };
            return (
              <View key={key} style={styles.dayGroup}>
                <SectionHeader
                  title={new Intl.DateTimeFormat(locale, {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long'
                  }).format(date)}
                />
                {lessons.map((lesson) => renderLesson(lesson, flags))}
              </View>
            );
          })}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  dayChips: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  dayGroup: { gap: 12 },
  lessonCard: { gap: 8 },
  lessonHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  lessonTitle: { flex: 1 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  freeWindowRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  freeWindowText: { flex: 1, gap: 2 }
});
