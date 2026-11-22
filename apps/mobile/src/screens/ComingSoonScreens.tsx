import TopActions from '../components/TopActions';
import { EmptyState, Screen, SectionHeader } from '../components/ui';
import type { IconName } from '../components/ui/types';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';

type ComingSoonProps = {
  title: string;
  icon: IconName;
};

function ComingSoonScreen({ title, icon }: ComingSoonProps) {
  const { language } = useApp();
  const t = translations[language];

  return (
    <Screen scrollable={false}>
      <TopActions showLogout={false} />
      <SectionHeader title={title} />
      <EmptyState icon={icon} title={t.comingSoonTitle} text={t.comingSoonMessage} />
    </Screen>
  );
}

function ScheduleScreen() {
  const { language } = useApp();
  return <ComingSoonScreen title={translations[language].scheduleTitle} icon="calendar-month-outline" />;
}

function StudyScreen() {
  const { language } = useApp();
  return <ComingSoonScreen title={translations[language].studyTitle} icon="school-outline" />;
}

function CampusAIScreen() {
  const { language } = useApp();
  return <ComingSoonScreen title={translations[language].campusAiTitle} icon="brain" />;
}

const ComingSoonScreens = {
  Schedule: ScheduleScreen,
  Study: StudyScreen,
  CampusAI: CampusAIScreen
};

export default ComingSoonScreens;
