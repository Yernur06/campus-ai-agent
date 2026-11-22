import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import TopActions from '../components/TopActions';
import {
  Avatar,
  BarChart,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  LineChart,
  ListItem,
  ProgressBar,
  ProgressRing,
  Screen,
  SectionHeader,
  SegmentedControl,
  Skeleton,
  StatCard,
  StatusBadge
} from '../components/ui';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';

type PreviewSegment = 'month' | 'term' | 'year';

export default function DesignPreviewScreen() {
  const { theme, language, profile } = useApp();
  const t = translations[language];
  const preview = t.designPreview;
  const [selectedSegment, setSelectedSegment] = useState<PreviewSegment>('term');
  const [isChipSelected, setIsChipSelected] = useState(true);

  const segments = [
    { label: preview.segmentMonth, value: 'month' as const },
    { label: preview.segmentTerm, value: 'term' as const },
    { label: preview.segmentYear, value: 'year' as const }
  ];
  const chartData = [
    { label: preview.chartLabels[0], value: 3.1 },
    { label: preview.chartLabels[1], value: 3.4 },
    { label: preview.chartLabels[2], value: 3.7 }
  ];

  return (
    <Screen>
      <TopActions showLogout={false} />
      <SectionHeader title={preview.title} />
      <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
        {preview.intro}
      </Text>

      <SectionHeader title={preview.surfaces} />
      <Card>
        <Text style={[theme.typography.subtitle, { color: theme.colors.text }]}>
          {preview.surfaceCard}
        </Text>
        <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
          {preview.intro}
        </Text>
      </Card>
      <Card variant="alt">
        <Text style={[theme.typography.subtitle, { color: theme.colors.text }]}>
          {preview.altCard}
        </Text>
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
          {preview.intro}
        </Text>
      </Card>

      <SectionHeader title={preview.statistics} />
      <View style={styles.row}>
        <StatCard
          label={preview.gpaLabel}
          value={preview.gpaValue}
          delta={preview.positiveDelta}
          trend="up"
          icon="school-outline"
        />
        <StatCard
          label={preview.creditsLabel}
          value={preview.creditsValue}
          delta={preview.negativeDelta}
          trend="down"
          icon="book-open-page-variant-outline"
        />
      </View>

      <SectionHeader title={preview.statuses} />
      <Card>
        <View style={styles.row}>
          <StatusBadge label={preview.success} variant="success" />
          <StatusBadge label={preview.warning} variant="warning" />
          <StatusBadge label={preview.danger} variant="danger" />
          <StatusBadge label={preview.info} variant="info" />
          <StatusBadge label={preview.neutral} variant="neutral" />
        </View>
      </Card>

      <SectionHeader title={preview.progress} />
      <Card>
        <ProgressBar value={68} accessibilityLabel={preview.progressBarLabel} />
        <ProgressRing value={68} accessibilityLabel={preview.progressRingLabel}>
          <Text style={[theme.typography.caption, { color: theme.colors.text, fontWeight: '700' }]}>
            {preview.ringValue}
          </Text>
        </ProgressRing>
      </Card>

      <SectionHeader title={preview.controls} />
      <Card>
        <View style={styles.row}>
          <Chip
            label={preview.selectedChip}
            selected={isChipSelected}
            onPress={() => setIsChipSelected((selected) => !selected)}
          />
          <Chip
            label={preview.defaultChip}
            selected={!isChipSelected}
            onPress={() => setIsChipSelected((selected) => !selected)}
          />
        </View>
        <SegmentedControl
          options={segments}
          value={selectedSegment}
          onChange={setSelectedSegment}
          accessibilityLabel={preview.controls}
        />
        <View style={styles.buttonList}>
          <Button label={preview.buttonPrimary} onPress={() => undefined} />
          <Button label={preview.buttonSecondary} onPress={() => undefined} variant="secondary" />
          <Button label={preview.buttonGhost} onPress={() => undefined} variant="ghost" />
          <Button label={preview.buttonDestructive} onPress={() => undefined} variant="destructive" />
          <Button label={preview.buttonLoading} onPress={() => undefined} loading />
        </View>
      </Card>

      <SectionHeader title={preview.lists} />
      <Card>
        <ListItem
          icon="calendar-clock-outline"
          title={preview.listTitle}
          subtitle={preview.listSubtitle}
          rightValue={preview.rightValue}
          onPress={() => undefined}
        />
        <View style={styles.avatarRow}>
          <Avatar
            name={preview.avatarName}
            photoUri={profile.photoUri}
            accessibilityLabel={preview.avatarLabel}
          />
          <Text style={[theme.typography.body, { color: theme.colors.text }]}>
            {preview.avatarName}
          </Text>
        </View>
      </Card>

      <SectionHeader title={preview.feedback} />
      <Card>
        <EmptyState
          icon="inbox-outline"
          title={preview.emptyTitle}
          text={preview.emptyMessage}
          actionLabel={preview.emptyAction}
          onAction={() => setIsChipSelected((selected) => !selected)}
        />
        <ErrorState
          message={preview.errorMessage}
          retryLabel={preview.retry}
          onRetry={() => setSelectedSegment('term')}
        />
        <Skeleton accessibilityLabel={preview.skeletonLabel} />
        <Skeleton width="62%" height={14} accessibilityLabel={preview.skeletonLabel} />
      </Card>

      <SectionHeader title={preview.charts} />
      <Card>
        <LineChart data={chartData} accessibilityLabel={preview.lineChartLabel} />
        <BarChart data={chartData} accessibilityLabel={preview.barChartLabel} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 },
  buttonList: { gap: 10 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 12 }
});
