import { useCallback, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import TopActions from '../components/TopActions';
import {
  Card,
  Chip,
  EmptyState,
  ErrorState,
  ListItem,
  ProgressRing,
  Screen,
  SegmentedControl,
  Skeleton,
  StatusBadge,
  type SegmentOption,
  type StatusVariant
} from '../components/ui';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import { useApiData } from '../hooks/useApiData';
import { getCurriculum } from '../services/studentApi';
import type { CurriculumStatus, StudentCurriculumResponse } from '../types/studentApi';
import type { StudentStackParamList } from '../types/navigation';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

export type StudyMode = 'grades' | 'gpa' | 'plan';
type CurriculumFilter = 'ALL' | CurriculumStatus;
type CurriculumItem = StudentCurriculumResponse['years'][number]['semesters'][number]['items'][number];
type CurriculumPrerequisite = CurriculumItem['prerequisites'][number];
type CurriculumYear = StudentCurriculumResponse['years'][number];
type CurriculumSemester = CurriculumYear['semesters'][number];

type CurriculumPlanPanelProps = {
  navigation?: NativeStackNavigationProp<StudentStackParamList>;
  currentSemesterNumber: number | null;
  segments: readonly SegmentOption<StudyMode>[];
  onModeChange: (mode: StudyMode) => void;
  refreshStudyData: () => Promise<void>;
  isStudyRefreshing: boolean;
};

const STATUS_VARIANTS: Record<CurriculumStatus, StatusVariant> = {
  PASSED: 'success',
  IN_PROGRESS: 'info',
  NOT_STARTED: 'neutral',
  FAILED: 'danger',
  LOCKED: 'warning'
};

function semesterKey(year: number, semester: number): string {
  return `${year}-${semester}`;
}

function getItems(curriculum: StudentCurriculumResponse): CurriculumItem[] {
  return curriculum.years.flatMap((year) =>
    year.semesters.flatMap((semester) => semester.items)
  );
}

function CurriculumItemModal({
  item,
  allItems,
  onClose
}: {
  item: CurriculumItem | null;
  allItems: readonly CurriculumItem[];
  onClose: () => void;
}) {
  const { theme, language } = useApp();
  const t = translations[language].curriculum;
  const itemMap = useMemo(
    () => new Map(allItems.map((planItem) => [planItem.id, planItem])),
    [allItems]
  );
  const statuses: Record<string, string> = t.statuses;
  const itemTypes: Record<string, string> = t.itemTypes;
  const prerequisites = item?.prerequisites ?? [];
  const missingPrerequisites = prerequisites.filter(
    (prerequisite) => itemMap.get(prerequisite.id)?.status !== 'PASSED'
  );

  const prerequisiteStatusLabel = (prerequisite: CurriculumPrerequisite): string => {
    const status = itemMap.get(prerequisite.id)?.status;
    return status
      ? statuses[status]
      : t.unknownPrerequisiteStatus;
  };

  return (
    <Modal
      visible={item !== null}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalRoot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.close}
          onPress={onClose}
          style={[styles.modalScrim, { backgroundColor: theme.colors.text, opacity: 0.48 }]}
        />
        {item ? (
          <SafeAreaView
            edges={['bottom']}
            style={[
              styles.sheet,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderTopLeftRadius: theme.radius.xl,
                borderTopRightRadius: theme.radius.xl
              }
            ]}
          >
            <View style={styles.sheetHeader}>
              <View style={[styles.sheetHandle, { backgroundColor: theme.colors.border }]} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t.close}
                onPress={onClose}
                hitSlop={8}
              >
                <MaterialCommunityIcons name="close" size={24} color={theme.colors.textMuted} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.sheetContent}>
              <Text style={[theme.typography.title, { color: theme.colors.text }]}>
                {item.name}
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                {item.code}
              </Text>
              <Card>
                <ListItem
                  icon="numeric"
                  title={t.credits(item.credits)}
                />
                <ListItem
                  icon="book-open-page-variant-outline"
                  title={t.typeLabel}
                  rightValue={itemTypes[item.type] ?? t.unknownType}
                />
                <ListItem
                  icon="check-circle-outline"
                  title={t.statusLabel}
                  rightValue={statuses[item.status] ?? t.unknownStatus}
                />
              </Card>

              {item.status === 'LOCKED' ? (
                <Card variant="alt" style={{ borderColor: theme.colors.warning }}>
                  <StatusBadge label={t.lockedExplanation} variant="warning" />
                  {missingPrerequisites.length > 0 ? missingPrerequisites.map((prerequisite) => (
                    <View key={prerequisite.id} style={styles.prerequisiteRow}>
                      <View style={styles.prerequisiteItem}>
                        <ListItem
                          icon="lock-outline"
                          title={prerequisite.name}
                          subtitle={prerequisite.code}
                          rightValue={prerequisiteStatusLabel(prerequisite)}
                        />
                      </View>
                      <StatusBadge label={t.missingStatus} variant="warning" />
                    </View>
                  )) : (
                    <Text style={[theme.typography.body, { color: theme.colors.text }]}>
                      {t.lockedPrerequisiteUnknown}
                    </Text>
                  )}
                </Card>
              ) : null}

              <Text style={[theme.typography.subtitle, { color: theme.colors.text }]}>
                {t.prerequisites}
              </Text>
              {prerequisites.length === 0 ? (
                <EmptyState icon="check-circle-outline" text={t.noPrerequisites} />
              ) : (
                <Card>
                  {prerequisites.map((prerequisite) => {
                    const status = itemMap.get(prerequisite.id)?.status;
                    return (
                      <View key={prerequisite.id} style={styles.prerequisiteRow}>
                        <View style={styles.prerequisiteItem}>
                          <ListItem
                            icon="book-open-page-variant-outline"
                            title={prerequisite.name}
                            subtitle={prerequisite.code}
                          />
                        </View>
                        <StatusBadge
                          label={status ? statuses[status] : t.unknownPrerequisiteStatus}
                          variant={status ? STATUS_VARIANTS[status] : 'neutral'}
                        />
                      </View>
                    );
                  })}
                </Card>
              )}
            </ScrollView>
          </SafeAreaView>
        ) : null}
      </View>
    </Modal>
  );
}

export function CurriculumPlanPanel({
  navigation,
  currentSemesterNumber,
  segments,
  onModeChange,
  refreshStudyData,
  isStudyRefreshing
}: CurriculumPlanPanelProps) {
  const { theme, themeName, language } = useApp();
  const t = translations[language];
  const curriculumText = t.curriculum;
  const [filter, setFilter] = useState<CurriculumFilter>('ALL');
  const [expandedYears, setExpandedYears] = useState<Set<number> | null>(null);
  const [expandedSemesters, setExpandedSemesters] = useState<Set<string> | null>(null);
  const [selectedItem, setSelectedItem] = useState<CurriculumItem | null>(null);
  const fetchCurriculum = useCallback(() => getCurriculum(), []);
  const {
    data,
    status,
    refresh,
    isRefreshing: isCurriculumRefreshing
  } = useApiData(fetchCurriculum);
  const refreshAll = useCallback(async (): Promise<void> => {
    await Promise.all([refresh(), refreshStudyData()]);
  }, [refresh, refreshStudyData]);

  const filters: readonly SegmentOption<CurriculumFilter>[] = [
    { label: curriculumText.filters.ALL, value: 'ALL' },
    { label: curriculumText.filters.IN_PROGRESS, value: 'IN_PROGRESS' },
    { label: curriculumText.filters.FAILED, value: 'FAILED' },
    { label: curriculumText.filters.NOT_STARTED, value: 'NOT_STARTED' },
    { label: curriculumText.filters.LOCKED, value: 'LOCKED' },
    { label: curriculumText.filters.PASSED, value: 'PASSED' }
  ];

  const currentYear = currentSemesterNumber === null
    ? null
    : Math.ceil(currentSemesterNumber / 2);
  const firstYear = data?.years[0]?.year ?? null;
  const defaultExpandedYear = currentYear !== null
    && data?.years.some((year) => year.year === currentYear)
    ? currentYear
    : firstYear;
  const semesterLocations = data?.years.flatMap((year) =>
    year.semesters.map((semester) => ({
      year: year.year,
      semesterNumber: semester.semesterNumber,
      key: semesterKey(year.year, semester.semesterNumber)
    }))
  ) ?? [];
  const currentSemesterKey = currentSemesterNumber === null
    ? null
    : semesterLocations.find(
      (semester) => semester.semesterNumber === currentSemesterNumber
    )?.key ?? null;
  const defaultExpandedSemester = currentSemesterKey ?? semesterLocations[0]?.key ?? null;
  const initialExpandedYears = defaultExpandedYear === null ? [] : [defaultExpandedYear];
  const initialExpandedSemesters = defaultExpandedSemester === null
    ? []
    : [defaultExpandedSemester];
  const statusLabels: Record<string, string> = curriculumText.statuses;
  const itemTypeLabels: Record<string, string> = curriculumText.itemTypes;
  const statusFilters = filters;

  const filteredYears = data?.years.map((year) => ({
    ...year,
    semesters: year.semesters.map((semester) => ({
      ...semester,
      items: semester.items.filter(
        (item) => filter === 'ALL' || item.status === filter
      )
    })).filter((semester) => semester.items.length > 0)
  })).filter((year) => year.semesters.length > 0) ?? [];
  const filteredCount = filteredYears.reduce(
    (count, year) => count + year.semesters.reduce(
      (semesterCount, semester) => semesterCount + semester.items.length,
      0
    ),
    0
  );
  const allItems = data ? getItems(data) : [];
  const statusVariants: Record<string, StatusVariant> = STATUS_VARIANTS;

  const toggleYear = (year: number) => {
    setExpandedYears((current) => {
      const next = new Set(current ?? initialExpandedYears);
      if (next.has(year)) {
        next.delete(year);
      } else {
        next.add(year);
      }
      return next;
    });
  };

  const toggleSemester = (year: number, semester: number) => {
    const key = semesterKey(year, semester);
    setExpandedSemesters((current) => {
      const next = new Set(current ?? initialExpandedSemesters);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const refreshing = isCurriculumRefreshing || isStudyRefreshing;

  return (
    <Screen refreshing={refreshing} onRefresh={() => { void refreshAll(); }}>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <TopActions showLogout={false} />
      <SegmentedControl
        options={segments}
        value="plan"
        onChange={onModeChange}
        accessibilityLabel={t.study.modeLabel}
      />
      <Card>
        <ListItem
          icon="chart-box-outline"
          title={t.academicProfile.openCardTitle}
          subtitle={t.academicProfile.openCardSubtitle}
          onPress={() => navigation?.navigate('AcademicProfile')}
        />
      </Card>

      {status === 'error' && !data ? (
        <ErrorState
          message={curriculumText.loadError}
          retryLabel={curriculumText.retry}
          onRetry={() => { void refreshAll(); }}
        />
      ) : null}
      {status === 'error' && data ? (
        <ErrorState
          message={curriculumText.loadError}
          retryLabel={curriculumText.retry}
          onRetry={() => { void refreshAll(); }}
        />
      ) : null}
      {!data && status === 'loading' ? (
        <>
          <Card><Skeleton height={112} accessibilityLabel={curriculumText.loading} /></Card>
          <Card><Skeleton height={210} accessibilityLabel={curriculumText.loading} /></Card>
        </>
      ) : null}

      {data ? (
        <>
          <Card variant="alt">
            <View style={styles.progressSummary}>
              <ProgressRing
                value={data.progress.percent}
                accessibilityLabel={curriculumText.progressAccessibility(data.progress.percent)}
              >
                <Text style={[theme.typography.caption, { color: theme.colors.text, fontWeight: '700' }]}>
                  {curriculumText.progressValue(data.progress.percent)}
                </Text>
              </ProgressRing>
              <View style={styles.progressCopy}>
                <Text style={[theme.typography.subtitle, { color: theme.colors.text }]}>
                  {curriculumText.progressTitle}
                </Text>
                <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
                  {curriculumText.progressCredits(
                    data.progress.earnedCredits,
                    data.progress.totalCredits
                  )}
                </Text>
              </View>
            </View>
          </Card>

          <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
            {curriculumText.filterLabel}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChips}
          >
            {statusFilters.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                selected={option.value === filter}
                onPress={() => setFilter(option.value)}
              />
            ))}
          </ScrollView>

          {data.years.length === 0 ? (
            <EmptyState icon="book-open-variant" text={curriculumText.noPlan} />
          ) : filteredCount === 0 ? (
            <EmptyState icon="filter-remove-outline" text={curriculumText.noFilteredItems} />
          ) : filteredYears.map((year: CurriculumYear) => {
            const yearExpanded = (expandedYears ?? new Set(initialExpandedYears)).has(year.year);
            return (
              <Card key={year.year} padding="md">
                <ListItem
                  icon="school-outline"
                  title={curriculumText.yearLabel(year.year)}
                  selected={yearExpanded}
                  onPress={() => toggleYear(year.year)}
                />
                {yearExpanded ? year.semesters.map((semester: CurriculumSemester) => {
                  const key = semesterKey(year.year, semester.semesterNumber);
                  const semesterExpanded = (
                    expandedSemesters ?? new Set(initialExpandedSemesters)
                  ).has(key);
                  return (
                    <View key={key} style={styles.semesterGroup}>
                      <ListItem
                        icon="calendar-month-outline"
                        title={curriculumText.semesterLabel(semester.semesterNumber)}
                        rightValue={String(semester.items.length)}
                        selected={semesterExpanded}
                        onPress={() => toggleSemester(year.year, semester.semesterNumber)}
                      />
                      {semesterExpanded ? semester.items.map((item) => (
                        <View key={item.id} style={styles.curriculumItemRow}>
                          <View style={styles.curriculumItem}>
                            <ListItem
                              icon="book-open-page-variant-outline"
                              title={item.name}
                              subtitle={curriculumText.itemSubtitle(item.code, item.credits)}
                              onPress={() => setSelectedItem(item)}
                            />
                          </View>
                          <View style={styles.itemBadges}>
                            <StatusBadge
                              label={itemTypeLabels[item.type] ?? curriculumText.unknownType}
                              variant={item.type === 'MANDATORY' ? 'info' : 'neutral'}
                            />
                            <StatusBadge
                              label={statusLabels[item.status] ?? curriculumText.unknownStatus}
                              variant={statusVariants[item.status] ?? 'neutral'}
                            />
                          </View>
                        </View>
                      )) : null}
                    </View>
                  );
                }) : null}
              </Card>
            );
          })}
          <CurriculumItemModal
            item={selectedItem}
            allItems={allItems}
            onClose={() => setSelectedItem(null)}
          />
        </>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  progressSummary: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  progressCopy: { flex: 1, gap: 6 },
  filterChips: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  semesterGroup: { marginLeft: 12, gap: 8 },
  curriculumItemRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginLeft: 12 },
  curriculumItem: { flex: 1 },
  itemBadges: { alignItems: 'flex-start', gap: 6 },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  modalScrim: { ...StyleSheet.absoluteFillObject },
  sheet: { borderWidth: 1, maxHeight: '86%', paddingHorizontal: 20, paddingTop: 12 },
  sheetHeader: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', minHeight: 28 },
  sheetHandle: { width: 42, height: 4, borderRadius: 2, position: 'absolute' },
  sheetContent: { gap: 14, paddingBottom: 20 },
  prerequisiteRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  prerequisiteItem: { flex: 1 }
});
