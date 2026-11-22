import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Text, View } from 'react-native';
import TopActions from '../components/TopActions';
import { Card, Chip, ListItem, Screen, SectionHeader } from '../components/ui';
import type { IconName } from '../components/ui/types';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import type { MoreStackParamList, StudentStackParamList } from '../types/navigation';

type ServicesScreenProps = NativeStackScreenProps<MoreStackParamList, 'Services'>;

type ServiceStatus = 'new' | 'available' | 'unavailable';

type Service = {
  id: number;
  serviceId: string;
  icon: IconName;
  status: ServiceStatus;
};

const services: Service[] = [
  { id: 0, serviceId: 'library', icon: 'bookshelf', status: 'available' },
  { id: 1, serviceId: 'cafeteria', icon: 'silverware-fork-knife', status: 'new' },
  { id: 2, serviceId: 'transport', icon: 'bus', status: 'available' },
  { id: 3, serviceId: 'it-support', icon: 'laptop', status: 'available' },
  { id: 4, serviceId: 'medical', icon: 'medical-bag', status: 'unavailable' },
  { id: 5, serviceId: 'sports', icon: 'dumbbell', status: 'new' },
  { id: 6, serviceId: 'dean', icon: 'office-building-outline', status: 'available' },
  { id: 7, serviceId: 'payments', icon: 'cash-multiple', status: 'available' }
];

export default function ServicesScreen({ navigation }: ServicesScreenProps) {
  const { theme, themeName, language } = useApp();
  const [selectedServices, setSelectedServices] = useState<number[]>([0, 3]);
  const [showSelectedOnly, setShowSelectedOnly] = useState(false);
  const t = translations[language];
  const studentNavigation = navigation.getParent<NativeStackNavigationProp<StudentStackParamList>>();
  const visibleServices = showSelectedOnly
    ? services.filter((service) => selectedServices.includes(service.id))
    : services;

  const toggleService = (service: Service) => {
    if (service.status === 'unavailable') {
      return;
    }

    setSelectedServices((current) => current.includes(service.id)
      ? current.filter((id) => id !== service.id)
      : [...current, service.id]);
  };

  return (
    <Screen>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <TopActions showLogout={false} />
      <SectionHeader title={t.servicesTitle} />
      <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
        {t.campusSubtitle}
      </Text>
      <View>
        <Chip
          label={t.selectedOnly}
          selected={showSelectedOnly}
          onPress={() => setShowSelectedOnly((visible) => !visible)}
        />
      </View>
      <Card padding="sm">
        {visibleServices.map((service) => {
          const isSelected = selectedServices.includes(service.id);
          const isUnavailable = service.status === 'unavailable';
          const [title, subtitle] = t.services[service.id];
          const rightValue = isUnavailable
            ? t.unavailable
            : isSelected
              ? t.selected
              : service.status === 'new'
                ? t.new
                : undefined;

          return (
            <ListItem
              key={service.id}
              icon={service.icon}
              title={title}
              subtitle={subtitle}
              rightValue={rightValue}
              selected={isSelected}
              disabled={isUnavailable}
              accessibilityHint={t.longPressToSelect}
              onPress={() => studentNavigation?.navigate('Details', {
                serviceId: service.serviceId,
                title
              })}
              onLongPress={() => toggleService(service)}
            />
          );
        })}
      </Card>
    </Screen>
  );
}
