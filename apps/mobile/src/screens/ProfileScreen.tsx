import type { CompositeScreenProps } from '@react-navigation/native';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import ProfilePhoto from '../components/ProfilePhoto';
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
  StatusBadge,
  type StatusVariant
} from '../components/ui';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import { useApiData } from '../hooks/useApiData';
import { getLocalProfilePhoto, saveLocalProfilePhoto } from '../services/localProfilePhoto';
import { getProfile } from '../services/studentApi';
import type { StudentProfileResponse } from '../types/studentApi';
import type { MainTabParamList, StudentStackParamList } from '../types/navigation';

type ProfileScreenProps = CompositeScreenProps<
  BottomTabScreenProps<MainTabParamList, 'Profile'>,
  NativeStackScreenProps<StudentStackParamList, 'MainTabs'>
>;

const ACADEMIC_STATUS_VARIANTS: Record<string, StatusVariant> = {
  STUDYING: 'success',
  ACADEMIC_LEAVE: 'warning',
  GRADUATE: 'neutral',
  EXPELLED: 'danger'
};

function ProfileSkeleton() {
  const { theme, themeName, language } = useApp();
  const t = translations[language];

  return (
    <Screen>
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <TopActions showLogout={false} />
      <Card variant="alt">
        <View style={styles.headerRow}>
          <Skeleton width={72} height={72} rounded accessibilityLabel={t.profile.studentTitle} />
          <View style={styles.headerCopy}>
            <Skeleton width="75%" height={26} accessibilityLabel={t.profile.studentTitle} />
            <Skeleton width="48%" accessibilityLabel={t.profile.fields.studentCode} />
            <Skeleton width="42%" height={28} rounded accessibilityLabel={t.profile.studentTitle} />
          </View>
        </View>
      </Card>
      <Card><Skeleton height={180} accessibilityLabel={t.profile.sections.study} /></Card>
      <Card><Skeleton height={110} accessibilityLabel={t.profile.sections.academic} /></Card>
    </Screen>
  );
}

export default function ProfileScreen({ navigation }: ProfileScreenProps) {
  const { theme, themeName, language, role, user, logout } = useApp();
  const t = translations[language];
  const profileText = t.profile;
  const studentNavigation = navigation.getParent<NativeStackNavigationProp<StudentStackParamList>>();
  const userId = user?.userId;
  const fetchProfile = useCallback(() => getProfile(), []);
  const { data: profile, status, refresh, isRefreshing } = useApiData<StudentProfileResponse>(
    fetchProfile,
    role === 'STUDENT'
  );
  const [localPhotoUri, setLocalPhotoUri] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    if (role !== 'STUDENT' || !userId) {
      setLocalPhotoUri(null);
      return () => {
        active = false;
      };
    }

    void getLocalProfilePhoto(userId).then((photoUri) => {
      if (active) {
        setLocalPhotoUri(photoUri);
      }
    }).catch((error: unknown) => {
      console.error('Failed to load the local profile photo.', error);
      if (active) {
        Alert.alert(t.errorTitle, profileText.photo.storageError);
      }
    });

    return () => {
      active = false;
    };
  }, [language, profileText.photo.storageError, role, t.errorTitle, userId]);

  const handleLocalPhotoChange = useCallback(async (photoUri: string | null): Promise<void> => {
    if (!userId) {
      return;
    }

    try {
      await saveLocalProfilePhoto(userId, photoUri);
      setLocalPhotoUri(photoUri);
    } catch (error) {
      console.error('Failed to save the local profile photo.', error);
      Alert.alert(t.errorTitle, profileText.photo.storageError);
    }
  }, [profileText.photo.storageError, t.errorTitle, userId]);

  const confirmLogout = () => {
    Alert.alert(profileText.confirmLogoutTitle, profileText.confirmLogoutMessage, [
      { text: profileText.actions.cancel, style: 'cancel' },
      {
        text: t.logout,
        style: 'destructive',
        onPress: () => {
          void logout().catch(() => Alert.alert(t.errorTitle, t.logoutFailed));
        }
      }
    ]);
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
        <Button
          label={t.logout}
          icon="logout"
          variant="destructive"
          onPress={confirmLogout}
        />
      </Screen>
    );
  }

  if (!profile && status === 'loading') {
    return <ProfileSkeleton />;
  }

  if (!profile && status === 'error') {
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

  if (!profile) {
    return <ProfileSkeleton />;
  }

  const academicStatuses: Record<string, string> = profileText.apiValues.academicStatus;
  const studyForms: Record<string, string> = profileText.apiValues.studyForm;
  const studyLanguages: Record<string, string> = profileText.apiValues.studyLanguage;
  const academicStatusLabel = academicStatuses[profile.academicStatus]
    ?? profileText.unknownAcademicStatus;
  const academicStatusVariant = ACADEMIC_STATUS_VARIANTS[profile.academicStatus] ?? 'neutral';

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
        <View style={styles.headerRow}>
          <Avatar
            name={profile.fullName}
            photoUri={localPhotoUri ?? profile.photoUrl}
            size={76}
            accessibilityLabel={t.profile.photo.photoLabel}
          />
          <View style={styles.headerCopy}>
            <Text style={[theme.typography.subtitle, { color: theme.colors.text }]}>
              {profile.fullName}
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              {profileText.fields.studentCode}
            </Text>
            <Text style={[theme.typography.body, { color: theme.colors.text }]}>
              {profile.studentCode}
            </Text>
            <StatusBadge label={academicStatusLabel} variant={academicStatusVariant} />
          </View>
        </View>
      </Card>

      <SectionHeader title={profileText.sections.photo} />
      <ProfilePhoto
        value={localPhotoUri}
        onChange={(photoUri) => { void handleLocalPhotoChange(photoUri); }}
      />
      <Text style={[theme.typography.caption, styles.localPhotoNote, { color: theme.colors.textMuted }]}>
        {profileText.photo.localOnly}
      </Text>

      <SectionHeader title={profileText.sections.study} />
      <Card>
        <ListItem
          icon="account-group-outline"
          title={profileText.fields.group}
          subtitle={profile.group.name}
          rightValue={profile.group.code}
        />
        <ListItem
          icon="numeric"
          title={profileText.fields.course}
          rightValue={String(profile.course)}
        />
        <ListItem
          icon="school-outline"
          title={profileText.fields.program}
          subtitle={profile.program.name}
          rightValue={profile.program.code}
        />
        <ListItem
          icon="domain"
          title={profileText.fields.institute}
          subtitle={profile.institute.name}
        />
        <ListItem
          icon="office-building-outline"
          title={profileText.fields.department}
          subtitle={profile.department.name}
          rightValue={profile.department.code}
        />
        <ListItem
          icon="clock-time-four-outline"
          title={profileText.fields.studyForm}
          subtitle={studyForms[profile.studyForm] ?? profileText.emptyValue}
        />
        <ListItem
          icon="translate"
          title={profileText.fields.studyLanguage}
          subtitle={studyLanguages[profile.studyLanguage] ?? profileText.emptyValue}
        />
      </Card>

      <SectionHeader title={profileText.sections.academic} />
      <View style={styles.statsGrid}>
        <StatCard
          label={profileText.stats.gpa}
          value={new Intl.NumberFormat(
            { ru: 'ru-RU', en: 'en-US', kk: 'kk-KZ' }[language],
            { minimumFractionDigits: 2, maximumFractionDigits: 2 }
          ).format(profile.gpa)}
          icon="school-outline"
        />
        <StatCard
          label={profileText.stats.earnedCredits}
          value={String(profile.earnedCredits)}
          icon="book-check-outline"
        />
      </View>
      <Card>
        <ListItem
          icon="card-account-details-outline"
          title={profileText.fields.iin}
          subtitle={profile.iin ?? profileText.emptyValue}
        />
      </Card>

      <Card>
        <ListItem
          icon="chart-box-outline"
          title={t.academicProfile.openCardTitle}
          subtitle={t.academicProfile.openCardSubtitle}
          onPress={() => studentNavigation?.navigate('AcademicProfile')}
        />
      </Card>

      <SectionHeader title={t.profileMoreTitle} />
      <Card>
        <ListItem
          icon="view-grid-outline"
          title={t.profileMoreTitle}
          subtitle={t.profileMoreSubtitle}
          onPress={() => studentNavigation?.navigate('More')}
        />
        {__DEV__ ? (
          <ListItem
            icon="palette-outline"
            title={t.designPreviewLink}
            onPress={() => studentNavigation?.navigate('DesignPreview')}
          />
        ) : null}
      </Card>

      <Button
        label={t.logout}
        icon="logout"
        variant="destructive"
        onPress={confirmLogout}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  headerCopy: { flex: 1, alignItems: 'flex-start', gap: 5 },
  localPhotoNote: { textAlign: 'center', paddingHorizontal: 8 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }
});
