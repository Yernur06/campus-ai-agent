import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { Button, Card, EmptyState, ErrorState, Screen, SectionHeader } from '../components/ui';
import TopActions from '../components/TopActions';
import { EVENTS_API_URL } from '../constants/config';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import { createEvent, deleteEvent, EventsApiError, getEvent, getEvents } from '../services/events';
import type { EventItem } from '../types/events';
import type { MoreStackParamList } from '../types/navigation';

type EventsScreenProps = NativeStackScreenProps<MoreStackParamList, 'Events'>;

export default function EventsScreen(_props: EventsScreenProps) {
  const { language, theme } = useApp();
  const t = translations[language];
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [seats, setSeats] = useState('');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [seatsError, setSeatsError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [detailEvent, setDetailEvent] = useState<EventItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  const getDisplayError = useCallback((cause: unknown): string => {
    if (cause instanceof EventsApiError) {
      if (cause.status === 0) {
        return t.events.networkError;
      }
      if (cause.status === 404) {
        return t.events.notFound;
      }
      return cause.message || t.events.unexpectedError;
    }

    return cause instanceof Error && cause.message
      ? cause.message
      : t.events.unexpectedError;
  }, [t.events]);

  const loadEvents = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError(null);
    try {
      if (!EVENTS_API_URL?.trim()) {
        setError(t.events.apiUrlMissing);
        return;
      }
      setEvents(await getEvents());
    } catch (cause) {
      setError(getDisplayError(cause));
    } finally {
      setLoading(false);
    }
  }, [getDisplayError, t.events.apiUrlMissing]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    if (selectedEventId === null) {
      return undefined;
    }

    let active = true;
    setDetailEvent(null);
    setDetailError(null);
    setDetailLoading(true);

    void getEvent(selectedEventId)
      .then((event) => {
        if (active) {
          setDetailEvent(event);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setDetailError(getDisplayError(cause));
        }
      })
      .finally(() => {
        if (active) {
          setDetailLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [getDisplayError, selectedEventId]);

  const handleCreate = async (): Promise<void> => {
    if (!EVENTS_API_URL?.trim()) {
      setFormError(t.events.apiUrlMissing);
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedSeats = seats.trim();
    const parsedSeats = Number(trimmedSeats);
    const nextTitleError = trimmedTitle ? null : t.events.invalidTitle;
    const nextSeatsError = trimmedSeats &&
      Number.isInteger(parsedSeats) &&
      parsedSeats >= 0
      ? null
      : t.events.invalidSeats;

    setTitleError(nextTitleError);
    setSeatsError(nextSeatsError);
    setFormError(null);
    if (nextTitleError || nextSeatsError) {
      return;
    }

    setCreating(true);
    try {
      await createEvent(trimmedTitle, parsedSeats);
      setTitle('');
      setSeats('');
      await loadEvents();
    } catch (cause) {
      setFormError(getDisplayError(cause));
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async (id: number): Promise<void> => {
    setDeletingId(id);
    setError(null);
    try {
      await deleteEvent(id);
      await loadEvents();
    } catch (cause) {
      setError(getDisplayError(cause));
    } finally {
      setDeletingId(null);
    }
  };

  const confirmDelete = (event: EventItem): void => {
    Alert.alert(t.events.deleteTitle, t.events.deleteMessage(event.title), [
      { text: t.events.cancel, style: 'cancel' },
      {
        text: t.events.confirmDelete,
        style: 'destructive',
        onPress: () => {
          void handleDelete(event.id);
        }
      }
    ]);
  };

  const renderEvent = ({ item }: { item: EventItem }) => (
    <Card padding="md" style={styles.eventCard}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, ${t.events.seatsAvailable(item.seats)}`}
        onPress={() => setSelectedEventId(item.id)}
        style={styles.eventDetails}
      >
        <Text style={[theme.typography.subtitle, { color: theme.colors.text }]}>
          {item.title}
        </Text>
        <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
          {t.events.seatsAvailable(item.seats)}
        </Text>
      </Pressable>
      <Button
        label={t.events.delete}
        onPress={() => confirmDelete(item)}
        variant="destructive"
        disabled={deletingId !== null}
      />
    </Card>
  );

  const listHeader = (
    <View style={{ gap: theme.spacing.md }}>
      <TopActions showLogout={false} />
      <SectionHeader title={t.events.title} />
      {error ? (
        <ErrorState
          message={error}
          retryLabel={t.events.retry}
          onRetry={() => {
            void loadEvents();
          }}
        />
      ) : null}
      <Card padding="md">
        <Text style={[theme.typography.caption, styles.fieldLabel, { color: theme.colors.text }]}>
          {t.events.titleLabel}
        </Text>
        <TextInput
          value={title}
          onChangeText={(value) => {
            setTitle(value);
            setTitleError(null);
            setFormError(null);
          }}
          placeholder={t.events.titlePlaceholder}
          placeholderTextColor={theme.colors.placeholder}
          autoCapitalize="words"
          accessibilityLabel={t.events.titleLabel}
          style={[
            styles.input,
            {
              backgroundColor: theme.colors.surface,
              borderColor: titleError ? theme.colors.error : theme.colors.border,
              borderRadius: theme.radius.md,
              color: theme.colors.text
            }
          ]}
        />
        {titleError ? (
          <Text style={[theme.typography.caption, { color: theme.colors.error }]}>{titleError}</Text>
        ) : null}
        <Text style={[theme.typography.caption, styles.fieldLabel, { color: theme.colors.text }]}>
          {t.events.seatsLabel}
        </Text>
        <TextInput
          value={seats}
          onChangeText={(value) => {
            setSeats(value);
            setSeatsError(null);
            setFormError(null);
          }}
          placeholder={t.events.seatsPlaceholder}
          placeholderTextColor={theme.colors.placeholder}
          keyboardType="number-pad"
          accessibilityLabel={t.events.seatsLabel}
          style={[
            styles.input,
            {
              backgroundColor: theme.colors.surface,
              borderColor: seatsError ? theme.colors.error : theme.colors.border,
              borderRadius: theme.radius.md,
              color: theme.colors.text
            }
          ]}
        />
        {seatsError ? (
          <Text style={[theme.typography.caption, { color: theme.colors.error }]}>{seatsError}</Text>
        ) : null}
        {formError ? (
          <Text accessibilityRole="alert" style={[theme.typography.body, { color: theme.colors.error }]}>
            {formError}
          </Text>
        ) : null}
        <Button
          label={t.events.create}
          onPress={() => {
            void handleCreate();
          }}
          loading={creating}
          icon="plus"
        />
      </Card>
    </View>
  );

  return (
    <Screen
      scrollable={false}
      padding="xs"
      contentContainerStyle={styles.fill}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.fill}
      >
        <FlatList
          data={events}
          renderItem={renderEvent}
          keyExtractor={(item) => String(item.id)}
          ListHeaderComponent={listHeader}
          ListEmptyComponent={loading ? (
            <View style={styles.loading}>
              <ActivityIndicator color={theme.colors.primary} />
              <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
                {t.events.loading}
              </Text>
            </View>
          ) : error ? null : (
            <EmptyState
              icon="calendar-blank-outline"
              title={t.events.emptyTitle}
              text={t.events.emptyMessage}
            />
          )}
          contentContainerStyle={[
            styles.listContent,
            { gap: theme.spacing.md, padding: theme.spacing.lg }
          ]}
          keyboardShouldPersistTaps="handled"
          refreshing={loading && events.length > 0}
          onRefresh={() => {
            void loadEvents();
          }}
        />
      </KeyboardAvoidingView>
      <Modal
        visible={selectedEventId !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedEventId(null)}
      >
        <View style={[styles.modalBackdrop, { padding: theme.spacing.lg }]}>
          <Card style={styles.modalCard}>
            <Text style={[theme.typography.subtitle, { color: theme.colors.text }]}>
              {t.events.detailsTitle}
            </Text>
            {detailLoading ? (
              <View style={styles.detailLoading}>
                <ActivityIndicator color={theme.colors.primary} />
                <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
                  {t.events.loadingDetails}
                </Text>
              </View>
            ) : detailError ? (
              <Text accessibilityRole="alert" style={[theme.typography.body, { color: theme.colors.error }]}>
                {detailError}
              </Text>
            ) : detailEvent ? (
              <View style={styles.detailContent}>
                <Text style={[theme.typography.body, { color: theme.colors.text }]}>
                  {detailEvent.title}
                </Text>
                <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
                  {t.events.seatsAvailable(detailEvent.seats)}
                </Text>
              </View>
            ) : null}
            <Button
              label={t.events.close}
              variant="secondary"
              onPress={() => setSelectedEventId(null)}
            />
          </Card>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  listContent: { flexGrow: 1 },
  eventCard: { flexDirection: 'row', alignItems: 'center' },
  eventDetails: { flex: 1, gap: 4, paddingVertical: 6 },
  fieldLabel: { fontWeight: '700' },
  input: { minHeight: 50, borderWidth: 1, paddingHorizontal: 14, fontSize: 16 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)'
  },
  modalCard: { width: '100%', maxWidth: 480 },
  detailLoading: { alignItems: 'center', gap: 12, padding: 16 },
  detailContent: { gap: 8, paddingVertical: 8 }
});
