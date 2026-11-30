import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  Button,
  Card,
  Chip,
  EmptyState,
  LineChart,
  ListItem,
  ProgressRing,
  Screen,
  SectionHeader,
  StatCard,
  StatusBadge
} from '../components/ui';
import type { ChartPoint } from '../components/ui';
import { translations } from '../constants/translations';
import { useApp } from '../context/AppContext';
import { cancelAction, confirmAction, getConversation, getConversations, sendMessage } from '../services/aiApi';
import { ApiError } from '../types/api';
import type {
  AiCard,
  AiConversationDetail,
  AiConversationSummary,
  AiPendingAction
} from '../types/ai';
import type {
  StudentFreeWindowsResponse,
  StudentGpaResponse,
  StudentScheduleLesson,
  StudentScheduleOccurrence
} from '../types/studentApi';
import type { MainTabParamList } from '../types/navigation';

type CampusAiScreenProps = BottomTabScreenProps<MainTabParamList, 'CampusAI'>;
type AiToolName =
  | 'getProfile'
  | 'getGpa'
  | 'getGrades'
  | 'getSchedule'
  | 'getFreeWindows'
  | 'getCurriculumProgress'
  | 'getAcademicDebt'
  | 'searchCampus'
  | 'listDocumentTypes'
  | 'prepareApplication';
type ActionStatus = 'pending' | 'confirmed' | 'cancelled' | 'expired';
type MessageRole = 'user' | 'assistant';

type ConversationMessage = {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  cards?: AiCard[];
  sources?: AiToolName[];
  pendingAction?: AiPendingAction;
  actionStatus?: ActionStatus;
  actionError?: string;
  applicationId?: string;
};

type ChatErrorKind = 'connection' | 'rateLimit' | 'server' | 'generic';

type StoredToolResult = {
  toolName: AiToolName;
  data: unknown;
};

const toolNames: readonly AiToolName[] = [
  'getProfile',
  'getGpa',
  'getGrades',
  'getSchedule',
  'getFreeWindows',
  'getCurriculumProgress',
  'getAcademicDebt',
  'searchCampus',
  'listDocumentTypes',
  'prepareApplication'
];

export default function CampusAiScreen({
  navigation,
  route
}: CampusAiScreenProps) {
  const { theme, themeName, language, role } = useApp();
  const t = translations[language];
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<ChatErrorKind | null>(null);
  const [retryMessage, setRetryMessage] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyItems, setHistoryItems] = useState<AiConversationSummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState(false);
  const [loadingConversationId, setLoadingConversationId] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<{
    messageId: string;
    operation: 'confirm' | 'cancel';
  } | null>(null);
  const sendingRef = useRef(false);
  const handledInitialMessageId = useRef<string | null>(null);
  const messageSequence = useRef(0);
  const scrollView = useRef<ScrollView>(null);

  const nextMessageId = useCallback((prefix: string): string => {
    messageSequence.current += 1;
    return `${prefix}-${Date.now()}-${messageSequence.current}`;
  }, []);

  const submitMessage = useCallback(async (
    value: string,
    startNewConversation = false,
    appendUserMessage = true
  ): Promise<void> => {
    const message = value.trim();
    if (!message || sendingRef.current) return;

    sendingRef.current = true;
    setSending(true);
    setChatError(null);
    setRetryMessage(message);
    setDraft('');

    if (startNewConversation) {
      setConversationId(null);
      setMessages(appendUserMessage ? [{
        id: nextMessageId('user'),
        role: 'user',
        content: message,
        createdAt: new Date().toISOString()
      }] : []);
    } else if (appendUserMessage) {
      setMessages((current) => [
        ...current,
        {
          id: nextMessageId('user'),
          role: 'user',
          content: message,
          createdAt: new Date().toISOString()
        }
      ]);
    }

    try {
      const response = await sendMessage({
        message,
        ...(!startNewConversation && conversationId
          ? { conversationId }
          : {})
      });
      setConversationId(response.conversationId);
      const sources = sourcesFromCards(response.cards);
      if (response.pendingAction && !sources.includes('prepareApplication')) {
        sources.push('prepareApplication');
      }
      setMessages((current) => [
        ...current,
        {
          id: nextMessageId('assistant'),
          role: 'assistant',
          content: response.reply,
          createdAt: new Date().toISOString(),
          cards: response.cards,
          sources,
          ...(response.pendingAction
            ? {
                pendingAction: response.pendingAction,
                actionStatus: 'pending' as const
              }
            : {})
        }
      ]);
      setRetryMessage(null);
    } catch (error) {
      setChatError(getChatErrorKind(error));
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  }, [conversationId, nextMessageId]);

  useEffect(() => {
    const initialMessage = route.params?.initialMessage?.trim();
    const requestId = route.params?.initialMessageId;
    if (
      role !== 'STUDENT' ||
      !initialMessage ||
      !requestId ||
      handledInitialMessageId.current === requestId
    ) {
      return;
    }

    handledInitialMessageId.current = requestId;
    navigation.setParams({
      initialMessage: undefined,
      initialMessageId: undefined
    });
    void submitMessage(initialMessage, true);
  }, [
    navigation,
    role,
    route.params?.initialMessage,
    route.params?.initialMessageId,
    submitMessage
  ]);

  const startNewChat = (): void => {
    setConversationId(null);
    setMessages([]);
    setDraft('');
    setRetryMessage(null);
    setChatError(null);
    setHistoryOpen(false);
  };

  const loadHistory = useCallback(async (): Promise<void> => {
    setHistoryLoading(true);
    setHistoryError(false);
    try {
      const result = await getConversations();
      setHistoryItems(result.items);
    } catch {
      setHistoryError(true);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  const openHistory = (): void => {
    setHistoryOpen(true);
    void loadHistory();
  };

  const openConversation = async (item: AiConversationSummary): Promise<void> => {
    setLoadingConversationId(item.id);
    try {
      const detail = await getConversation(item.id);
      setMessages(messagesFromConversation(detail));
      setConversationId(detail.id);
      setDraft('');
      setRetryMessage(null);
      setChatError(null);
      setHistoryOpen(false);
    } catch {
      setHistoryError(true);
    } finally {
      setLoadingConversationId(null);
    }
  };

  const updateActionMessage = (
    messageId: string,
    update: Partial<ConversationMessage>
  ): void => {
    setMessages((current) =>
      current.map((message) =>
        message.id === messageId ? { ...message, ...update } : message
      )
    );
  };

  const confirmPendingAction = async (
    message: ConversationMessage
  ): Promise<void> => {
    if (!message.pendingAction || actionBusy) return;
    setActionBusy({ messageId: message.id, operation: 'confirm' });
    updateActionMessage(message.id, { actionError: undefined });
    try {
      const result = await confirmAction(message.pendingAction.id);
      updateActionMessage(message.id, {
        actionStatus: 'confirmed',
        applicationId: result.applicationId
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 410) {
        updateActionMessage(message.id, {
          actionStatus: 'expired',
          actionError: t.ai.actionExpired
        });
      } else {
        updateActionMessage(message.id, { actionError: t.ai.actionError });
      }
    } finally {
      setActionBusy(null);
    }
  };

  const cancelPendingAction = async (
    message: ConversationMessage
  ): Promise<void> => {
    if (!message.pendingAction || actionBusy) return;
    setActionBusy({ messageId: message.id, operation: 'cancel' });
    updateActionMessage(message.id, { actionError: undefined });
    try {
      await cancelAction(message.pendingAction.id);
      updateActionMessage(message.id, { actionStatus: 'cancelled' });
    } catch (error) {
      if (error instanceof ApiError && error.status === 410) {
        updateActionMessage(message.id, {
          actionStatus: 'expired',
          actionError: t.ai.actionExpired
        });
      } else {
        updateActionMessage(message.id, { actionError: t.ai.actionError });
      }
    } finally {
      setActionBusy(null);
    }
  };

  const sendCurrentDraft = (): void => {
    void submitMessage(draft);
  };

  if (role !== 'STUDENT') {
    return (
      <Screen>
        <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
        <EmptyState
          icon="school-outline"
          text={t.dashboard.studentOnlyMessage}
          accessibilityLabel={t.dashboard.studentOnlyMessage}
        />
      </Screen>
    );
  }

  return (
    <Screen
      scrollable={false}
      padding="md"
      contentContainerStyle={styles.screenContent}
    >
      <StatusBar style={themeName === 'dark' ? 'light' : 'dark'} />
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <Text style={[theme.typography.caption, { color: theme.colors.accent }]}>
            {t.portalEyebrow}
          </Text>
          <Text style={[theme.typography.subtitle, { color: theme.colors.text }]}>
            {t.ai.title}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
            {t.ai.subtitle}
          </Text>
        </View>
        <View style={styles.headerActions}>
          <HeaderIconButton
            icon="history"
            label={t.ai.history}
            onPress={openHistory}
            disabled={sending}
          />
          <HeaderIconButton
            icon="plus"
            label={t.ai.newChat}
            onPress={startNewChat}
            disabled={sending}
          />
        </View>
      </View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardArea}
      >
        <ScrollView
          ref={scrollView}
          style={styles.messageScroll}
          contentContainerStyle={styles.messageContent}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => scrollView.current?.scrollToEnd({ animated: true })}
        >
          {messages.length === 0 ? (
            <EmptyConversation
              onPrompt={(prompt) => { void submitMessage(prompt); }}
            />
          ) : messages.map((message) => (
            <ConversationMessageView
              key={message.id}
              message={message}
              actionBusy={actionBusy?.messageId === message.id ? actionBusy.operation : null}
              onConfirm={() => { void confirmPendingAction(message); }}
              onCancel={() => { void cancelPendingAction(message); }}
            />
          ))}

          {sending ? <TypingIndicator /> : null}
          {chatError ? (
            <ErrorCard
              error={chatError}
              onRetry={() => {
                if (retryMessage) void submitMessage(retryMessage, false, false);
              }}
            />
          ) : null}
        </ScrollView>

        <View
          style={[
            styles.composer,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radius.lg
            }
          ]}
        >
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={t.ai.inputPlaceholder}
            placeholderTextColor={theme.colors.placeholder}
            editable={!sending}
            multiline
            maxLength={1000}
            accessibilityLabel={t.ai.inputPlaceholder}
            style={[
              styles.composerInput,
              { color: theme.colors.text }
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.ai.send}
            accessibilityState={{ disabled: sending || !draft.trim(), busy: sending }}
            disabled={sending || !draft.trim()}
            onPress={sendCurrentDraft}
            style={({ pressed }) => [
              styles.sendButton,
              {
                backgroundColor: theme.colors.primary,
                borderRadius: theme.radius.md,
                opacity: sending || !draft.trim() ? 0.5 : pressed ? 0.78 : 1
              }
            ]}
          >
            {sending ? (
              <ActivityIndicator color={theme.colors.background} size="small" />
            ) : (
              <MaterialCommunityIcons
                name="send"
                size={20}
                color={theme.colors.background}
              />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>

      <ConversationHistoryModal
        visible={historyOpen}
        items={historyItems}
        loading={historyLoading}
        error={historyError}
        loadingConversationId={loadingConversationId}
        onClose={() => setHistoryOpen(false)}
        onRetry={() => { void loadHistory(); }}
        onSelect={(item) => { void openConversation(item); }}
      />
    </Screen>
  );
}

function HeaderIconButton({
  icon,
  label,
  onPress,
  disabled = false
}: {
  icon: 'history' | 'plus' | 'close';
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const { theme } = useApp();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.headerIconButton,
        {
          backgroundColor: theme.colors.surfaceAlt,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.md,
          opacity: disabled ? 0.45 : pressed ? 0.75 : 1
        }
      ]}
    >
      <MaterialCommunityIcons name={icon} size={21} color={theme.colors.primary} />
    </Pressable>
  );
}

function EmptyConversation({ onPrompt }: { onPrompt: (prompt: string) => void }) {
  const { theme, language } = useApp();
  const t = translations[language];
  const prompts = Object.values(t.ai.suggestions);

  return (
    <View style={styles.emptyConversation}>
      <Card variant="alt">
        <View style={styles.emptyHeading}>
          <View style={[styles.aiIcon, {
            backgroundColor: theme.colors.selected,
            borderRadius: theme.radius.md
          }]}>
            <MaterialCommunityIcons name="brain" size={24} color={theme.colors.primary} />
          </View>
          <Text style={[theme.typography.subtitle, { color: theme.colors.text, flex: 1 }]}>
            {t.ai.emptyTitle}
          </Text>
        </View>
        <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
          {t.ai.emptyMessage}
        </Text>
      </Card>
      <SectionHeader title={t.ai.suggestionsTitle} />
      <View style={styles.promptChips}>
        {prompts.map((prompt) => (
          <Chip
            key={prompt}
            label={prompt}
            onPress={() => onPrompt(prompt)}
          />
        ))}
      </View>
    </View>
  );
}

function ConversationMessageView({
  message,
  actionBusy,
  onConfirm,
  onCancel
}: {
  message: ConversationMessage;
  actionBusy: 'confirm' | 'cancel' | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { theme, language } = useApp();
  const t = translations[language];
  const isAssistant = message.role === 'assistant';

  return (
    <View style={styles.messageGroup}>
      <View style={[
        styles.messageRow,
        isAssistant ? styles.assistantRow : styles.userRow
      ]}>
        {isAssistant ? (
          <View style={[styles.messageIcon, {
            backgroundColor: theme.colors.selected,
            borderRadius: theme.radius.full
          }]}>
            <MaterialCommunityIcons name="brain" size={16} color={theme.colors.primary} />
          </View>
        ) : null}
        <View style={[
          styles.messageBubble,
          {
            backgroundColor: isAssistant ? theme.colors.surface : theme.colors.selected,
            borderColor: theme.colors.border,
            borderRadius: theme.radius.lg
          }
        ]}>
          <Text style={[theme.typography.body, { color: theme.colors.text }]}>
            {message.content}
          </Text>
        </View>
      </View>
      {isAssistant ? (
        <View style={styles.resultStack}>
          {message.cards?.map((card, index) => (
            <ResultCard
              key={`${message.id}-${card.type}-${index}`}
              card={card}
              skipApplication={Boolean(message.pendingAction)}
            />
          ))}
          {message.pendingAction ? (
            <ActionPreviewCard
              action={message.pendingAction}
              status={message.actionStatus ?? 'pending'}
              busy={actionBusy}
              actionError={message.actionError}
              applicationId={message.applicationId}
              onConfirm={onConfirm}
              onCancel={onCancel}
            />
          ) : null}
          {message.sources?.length ? (
            <View style={styles.sourceLine}>
              <MaterialCommunityIcons
                name="database-check-outline"
                size={15}
                color={theme.colors.textMuted}
              />
              <Text style={[theme.typography.caption, styles.sourceText, { color: theme.colors.textMuted }]}>
                {t.ai.basedOn(message.sources.map((name) => t.ai.tools[name]).join(', '))}
              </Text>
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

function ResultCard({
  card,
  skipApplication
}: {
  card: AiCard;
  skipApplication: boolean;
}) {
  const { theme, language } = useApp();
  const t = translations[language];

  if (card.type === 'schedule') {
    const freeWindows = getFreeWindowsData(card.data);
    if (freeWindows) {
      return (
        <Card variant="alt" padding="md">
          <SectionHeader title={t.ai.freeWindows} />
          {freeWindows.windows.length === 0 ? (
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              {t.ai.noFreeWindows}
            </Text>
          ) : freeWindows.windows.map((window, index) => (
            <ListItem
              key={`${window.startTime}-${index}`}
              icon="clock-outline"
              title={t.dashboard.timeRange(window.startTime, window.endTime)}
              subtitle={t.schedule.freeWindowDuration(window.durationMinutes)}
            />
          ))}
        </Card>
      );
    }
    const lessons = getLessons(card.data);
    return (
      <Card variant="alt" padding="md">
        <SectionHeader title={t.ai.scheduleCard} />
        {lessons.length === 0 ? (
          <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
            {t.ai.noLessons}
          </Text>
        ) : lessons.map(({ lesson, date }) => (
          <ListItem
            key={`${date ?? ''}-${lesson.id}`}
            icon="book-open-page-variant-outline"
            title={date ? `${date} · ${lesson.subject.name}` : lesson.subject.name}
            subtitle={t.dashboard.lessonDetails(
              t.dashboard.classroom(lesson.classroom.building, lesson.classroom.roomNumber),
            lessonTypeLabel(
              lesson.lessonType,
              t.dashboard.lessonTypes,
              t.dashboard.unknownLessonType
            )
            )}
            rightValue={t.dashboard.timeRange(lesson.startTime, lesson.endTime)}
          />
        ))}
      </Card>
    );
  }

  if (card.type === 'gpa') {
    return <GpaResultCard data={card.data} />;
  }

  if (card.type === 'curriculum') {
    const progress = card.data;
    return (
      <Card variant="alt" padding="md">
        <SectionHeader title={t.ai.curriculumCard} />
        <View style={styles.progressRow}>
          <ProgressRing
            value={progress.percent}
            accessibilityLabel={t.curriculum.progressAccessibility(progress.percent)}
          >
            <Text style={[theme.typography.caption, {
              color: theme.colors.text,
              fontWeight: '700'
            }]}>
              {t.curriculum.progressValue(progress.percent)}
            </Text>
          </ProgressRing>
          <View style={styles.progressCopy}>
            <Text style={[theme.typography.subtitle, { color: theme.colors.text }]}>
              {t.ai.curriculumCredits(progress.earnedCredits, progress.totalCredits)}
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              {t.ai.earnedCredits}
            </Text>
          </View>
        </View>
      </Card>
    );
  }

  if (card.type === 'debts') {
    return (
      <Card variant="alt" padding="md">
        <SectionHeader title={t.ai.debtsCard} />
        {card.data.length === 0 ? (
          <View style={styles.emptyDebt}>
            <StatusBadge label={t.ai.debtsEmptyTitle} variant="success" />
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              {t.ai.debtsEmptyMessage}
            </Text>
          </View>
        ) : card.data.map((debt) => (
          <View key={debt.subjectId} style={styles.debtRow}>
            <ListItem
              icon="book-alert-outline"
              title={debt.name}
              subtitle={debt.code}
            />
            <StatusBadge label={t.ai.debtStatus} variant="danger" />
          </View>
        ))}
      </Card>
    );
  }

  if (card.type === 'campus') {
    return (
      <Card variant="alt" padding="md">
        <SectionHeader title={t.ai.campusCard} />
        {card.data.length === 0 ? (
          <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
            {t.ai.noCampusResults}
          </Text>
        ) : card.data.map((object) => (
          <ListItem
            key={object.id}
            icon={campusIcon(object.type)}
            title={object.name}
            subtitle={[
              object.location ? `${t.ai.location}: ${object.location}` : null,
              object.workingHours ? `${t.ai.workingHours}: ${object.workingHours}` : null,
              object.department?.name ?? null
            ].filter(Boolean).join(' · ')}
          />
        ))}
      </Card>
    );
  }

  if (card.type === 'application' && !skipApplication) {
    return (
      <Card variant="alt" padding="md">
        <SectionHeader title={t.ai.applicationPreview} />
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
          {t.ai.applicationTitle}
        </Text>
        <Text style={[theme.typography.body, { color: theme.colors.text, fontWeight: '700' }]}>
          {card.data.title}
        </Text>
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
          {t.ai.applicationBody}
        </Text>
        <Text selectable style={[theme.typography.body, { color: theme.colors.text }]}>
          {card.data.body}
        </Text>
      </Card>
    );
  }

  return null;
}

function GpaResultCard({ data }: { data: StudentGpaResponse }) {
  const { theme, language } = useApp();
  const t = translations[language];
  const trend = data.trend;
  const previous = trend.length > 1 ? trend[trend.length - 2]?.gpa : undefined;
  const latest = trend[trend.length - 1]?.gpa;
  const delta = previous !== undefined && latest !== undefined
    ? latest - previous
    : undefined;
  const trendDirection = delta === undefined || delta === 0
    ? 'neutral'
    : delta > 0
      ? 'up'
      : 'down';
  const locale = { ru: 'ru-RU', en: 'en-US', kk: 'kk-KZ' }[language];
  const chartData: ChartPoint[] = trend.map((entry) => ({
    label: t.study.semesterShort(entry.semesterNumber),
    value: entry.gpa
  }));
  const deltaLabel = delta === undefined
    ? undefined
    : t.ai.gpaDelta(new Intl.NumberFormat(locale, {
        signDisplay: 'always',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(delta));

  return (
    <Card variant="alt" padding="md">
      <SectionHeader title={t.ai.gpaCard} />
      <View style={styles.statRow}>
        <StatCard
          label={t.ai.overallGpa}
          value={new Intl.NumberFormat(locale, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
          }).format(data.overallGpa)}
          delta={deltaLabel}
          trend={trendDirection}
          icon="chart-line"
        />
        <StatCard
          label={t.ai.earnedCredits}
          value={String(data.earnedCredits)}
          icon="book-check-outline"
        />
      </View>
      {chartData.length ? (
        <>
          <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
            {t.ai.gpaTrend}
          </Text>
          <LineChart
            data={chartData}
            accessibilityLabel={t.study.chartAccessibility}
          />
        </>
      ) : null}
    </Card>
  );
}

function ActionPreviewCard({
  action,
  status,
  busy,
  actionError,
  applicationId,
  onConfirm,
  onCancel
}: {
  action: AiPendingAction;
  status: ActionStatus;
  busy: 'confirm' | 'cancel' | null;
  actionError?: string;
  applicationId?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { theme, language } = useApp();
  const t = translations[language];
  const [expiredByTime, setExpiredByTime] = useState(
    () => Date.now() >= new Date(action.expiresAt).getTime()
  );

  useEffect(() => {
    if (status !== 'pending') return undefined;
    const remaining = new Date(action.expiresAt).getTime() - Date.now();
    if (remaining <= 0) {
      setExpiredByTime(true);
      return undefined;
    }
    const timer = setTimeout(() => setExpiredByTime(true), remaining);
    return () => clearTimeout(timer);
  }, [action.expiresAt, status]);

  const isExpired = status === 'expired' || (status === 'pending' && expiredByTime);
  const effectiveStatus = isExpired ? 'expired' : status;
  const expiresAt = new Date(action.expiresAt).toLocaleTimeString(
    { ru: 'ru-RU', en: 'en-US', kk: 'kk-KZ' }[language],
    { hour: '2-digit', minute: '2-digit' }
  );

  return (
    <Card variant="alt" padding="md">
      <View style={styles.actionHeading}>
        <MaterialCommunityIcons name="file-document-edit-outline" size={21} color={theme.colors.primary} />
        <Text style={[theme.typography.subtitle, styles.actionTitle, { color: theme.colors.text }]}>
          {t.ai.applicationPreview}
        </Text>
        {effectiveStatus === 'confirmed' ? (
          <StatusBadge label={t.ai.statusSubmitted} variant="success" />
        ) : effectiveStatus === 'cancelled' ? (
          <StatusBadge label={t.ai.actionCancelled} variant="neutral" />
        ) : effectiveStatus === 'expired' ? (
          <StatusBadge label={t.ai.statusExpired} variant="warning" />
        ) : null}
      </View>
      <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
        {t.ai.applicationTitle}
      </Text>
      <Text style={[theme.typography.body, { color: theme.colors.text, fontWeight: '700' }]}>
        {action.title}
      </Text>
      <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
        {t.ai.applicationBody}
      </Text>
      <Text selectable style={[theme.typography.body, { color: theme.colors.text }]}>
        {action.body}
      </Text>
      {effectiveStatus === 'pending' ? (
        <>
          <Text style={[theme.typography.caption, { color: theme.colors.warning }]}>
            {t.ai.expiresAt(expiresAt)}
          </Text>
          {actionError ? (
            <Text accessibilityRole="alert" style={[theme.typography.caption, { color: theme.colors.error }]}>
              {actionError}
            </Text>
          ) : null}
          <View style={styles.actionButtons}>
            <Button
              label={busy === 'confirm' ? t.ai.confirming : t.ai.confirm}
              icon="check"
              loading={busy === 'confirm'}
              disabled={Boolean(busy) || expiredByTime}
              onPress={onConfirm}
            />
            <Button
              label={busy === 'cancel' ? t.ai.cancelling : t.ai.cancel}
              variant="secondary"
              icon="close"
              loading={busy === 'cancel'}
              disabled={Boolean(busy) || expiredByTime}
              onPress={onCancel}
            />
          </View>
        </>
      ) : null}
      {effectiveStatus === 'confirmed' ? (
        <View style={styles.confirmedResult}>
          <Text style={[theme.typography.body, { color: theme.colors.success }]}>
            {t.ai.actionSubmitted}
          </Text>
          {applicationId ? (
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              {t.ai.applicationId(applicationId)}
            </Text>
          ) : null}
        </View>
      ) : null}
      {effectiveStatus === 'expired' ? (
        <Text accessibilityRole="alert" style={[theme.typography.caption, { color: theme.colors.error }]}>
          {actionError ?? t.ai.actionExpired}
        </Text>
      ) : null}
    </Card>
  );
}

function TypingIndicator() {
  const { theme, language } = useApp();
  const t = translations[language];

  return (
    <View style={styles.typingRow}>
      <ActivityIndicator size="small" color={theme.colors.primary} />
      <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
        {t.ai.typing}
      </Text>
    </View>
  );
}

function ErrorCard({
  error,
  onRetry
}: {
  error: ChatErrorKind;
  onRetry: () => void;
}) {
  const { theme, language } = useApp();
  const t = translations[language];
  const message = {
    connection: t.ai.connectionError,
    rateLimit: t.ai.rateLimitError,
    server: t.ai.serverError,
    generic: t.ai.genericError
  }[error];

  return (
    <Card variant="alt" padding="md">
      <Text accessibilityRole="alert" style={[theme.typography.body, { color: theme.colors.error }]}>
        {message}
      </Text>
      <Button
        label={t.ai.retry}
        icon="refresh"
        variant="secondary"
        onPress={onRetry}
      />
    </Card>
  );
}

function ConversationHistoryModal({
  visible,
  items,
  loading,
  error,
  loadingConversationId,
  onClose,
  onRetry,
  onSelect
}: {
  visible: boolean;
  items: AiConversationSummary[];
  loading: boolean;
  error: boolean;
  loadingConversationId: string | null;
  onClose: () => void;
  onRetry: () => void;
  onSelect: (item: AiConversationSummary) => void;
}) {
  const { theme, language } = useApp();
  const t = translations[language];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      presentationStyle="fullScreen"
    >
      <View style={[styles.historyRoot, { backgroundColor: theme.colors.background }]}>
        <View style={styles.historyHeader}>
          <Text style={[theme.typography.subtitle, styles.historyTitle, { color: theme.colors.text }]}>
            {t.ai.historyTitle}
          </Text>
          <HeaderIconButton icon="plus" label={t.ai.close} onPress={onClose} />
        </View>
        {loading ? (
          <View style={styles.historyStatus}>
            <ActivityIndicator color={theme.colors.primary} />
            <Text style={[theme.typography.body, { color: theme.colors.textMuted }]}>
              {t.ai.loadingHistory}
            </Text>
          </View>
        ) : error ? (
          <View style={styles.historyStatus}>
            <Text style={[theme.typography.body, { color: theme.colors.error }]}>
              {t.ai.historyError}
            </Text>
            <Button label={t.ai.retry} variant="secondary" icon="refresh" onPress={onRetry} />
          </View>
        ) : items.length === 0 ? (
          <EmptyState
            icon="message-text-outline"
            text={t.ai.noConversations}
          />
        ) : (
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.historyList}
            renderItem={({ item }) => (
              <ListItem
                icon="message-text-outline"
                title={item.title || t.ai.untitledConversation}
                subtitle={new Date(item.updatedAt).toLocaleDateString(
                  { ru: 'ru-RU', en: 'en-US', kk: 'kk-KZ' }[language]
                )}
                rightValue={loadingConversationId === item.id ? t.ai.loadingHistory : undefined}
                disabled={Boolean(loadingConversationId)}
                onPress={() => onSelect(item)}
              />
            )}
          />
        )}
      </View>
    </Modal>
  );
}

function sourcesFromCards(cards: AiCard[]): AiToolName[] {
  return uniqueToolNames(cards.map((card) => {
    if (card.type === 'schedule') {
      return getFreeWindowsData(card.data) ? 'getFreeWindows' : 'getSchedule';
    }
    if (card.type === 'gpa') return 'getGpa';
    if (card.type === 'curriculum') return 'getCurriculumProgress';
    if (card.type === 'debts') return 'getAcademicDebt';
    if (card.type === 'campus') return 'searchCampus';
    return 'prepareApplication';
  }));
}

function messagesFromConversation(
  conversation: AiConversationDetail
): ConversationMessage[] {
  const result: ConversationMessage[] = [];
  let pendingTools: StoredToolResult[] = [];

  for (const message of conversation.messages) {
    if (message.role === 'TOOL') {
      const toolResult = parseStoredToolResult(message.content);
      if (toolResult) pendingTools.push(toolResult);
      continue;
    }
    if (message.role === 'USER') {
      pendingTools = [];
      result.push({
        id: message.id,
        role: 'user',
        content: message.content,
        createdAt: message.createdAt
      });
      continue;
    }

    const cards = pendingTools
      .map(cardFromStoredTool)
      .filter((card): card is AiCard => card !== undefined);
    result.push({
      id: message.id,
      role: 'assistant',
      content: message.content,
      createdAt: message.createdAt,
      cards,
      sources: uniqueToolNames(pendingTools.map((tool) => tool.toolName))
    });
    pendingTools = [];
  }

  return result;
}

function parseStoredToolResult(content: string): StoredToolResult | undefined {
  try {
    const value: unknown = JSON.parse(content);
    if (!isRecord(value) || !isAiToolName(value.toolName)) return undefined;
    return { toolName: value.toolName, data: value.data };
  } catch {
    return undefined;
  }
}

function cardFromStoredTool(tool: StoredToolResult): AiCard | undefined {
  const data = tool.data;
  if (isRecord(data) && 'error' in data) return undefined;

  switch (tool.toolName) {
    case 'getSchedule':
    case 'getFreeWindows': {
      if (Array.isArray(data)) {
        const scheduleData = data as StudentScheduleLesson[] | StudentScheduleOccurrence[];
        return { type: 'schedule', data: scheduleData };
      }
      if (tool.toolName === 'getFreeWindows' && isFreeWindowsData(data)) {
        return { type: 'schedule', data };
      }
      return undefined;
    }
    case 'getGpa':
      return isGpaData(data) ? { type: 'gpa', data } : undefined;
    case 'getCurriculumProgress':
      return isCurriculumData(data) ? { type: 'curriculum', data } : undefined;
    case 'getAcademicDebt':
      return Array.isArray(data) ? {
        type: 'debts',
        data: data as Extract<AiCard, { type: 'debts' }>['data']
      } : undefined;
    case 'searchCampus':
      return Array.isArray(data) ? {
        type: 'campus',
        data: data as Extract<AiCard, { type: 'campus' }>['data']
      } : undefined;
    case 'prepareApplication':
      return isRecord(data) &&
        typeof data.title === 'string' &&
        typeof data.body === 'string'
        ? { type: 'application', data: { title: data.title, body: data.body } }
        : undefined;
    default:
      return undefined;
  }
}

function getLessons(
  data: StudentScheduleLesson[] | StudentScheduleOccurrence[] | StudentFreeWindowsResponse
): Array<{ lesson: StudentScheduleLesson; date?: string }> {
  if (!Array.isArray(data)) return [];
  return data.map((item) => isScheduleOccurrence(item)
    ? { lesson: item.lesson, date: item.date }
    : { lesson: item });
}

function isScheduleOccurrence(
  item: StudentScheduleLesson | StudentScheduleOccurrence
): item is StudentScheduleOccurrence {
  return 'lesson' in item;
}

function getFreeWindowsData(
  data: StudentScheduleLesson[] | StudentScheduleOccurrence[] | StudentFreeWindowsResponse
): StudentFreeWindowsResponse | undefined {
  return !Array.isArray(data) && 'windows' in data ? data : undefined;
}

function isFreeWindowsData(value: unknown): value is StudentFreeWindowsResponse {
  return isRecord(value) &&
    typeof value.date === 'string' &&
    Array.isArray(value.windows);
}

function isGpaData(value: unknown): value is StudentGpaResponse {
  return isRecord(value) &&
    typeof value.overallGpa === 'number' &&
    typeof value.earnedCredits === 'number' &&
    Array.isArray(value.trend) &&
    Array.isArray(value.semesters);
}

function isCurriculumData(
  value: unknown
): value is Extract<AiCard, { type: 'curriculum' }>['data'] {
  return isRecord(value) &&
    typeof value.totalCredits === 'number' &&
    typeof value.earnedCredits === 'number' &&
    typeof value.percent === 'number';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAiToolName(value: unknown): value is AiToolName {
  return typeof value === 'string' && toolNames.includes(value as AiToolName);
}

function uniqueToolNames(names: AiToolName[]): AiToolName[] {
  return [...new Set(names)];
}

function getChatErrorKind(error: unknown): ChatErrorKind {
  if (!(error instanceof ApiError)) return 'generic';
  if (error.status === 0) return 'connection';
  if (error.status === 429) return 'rateLimit';
  if (error.status >= 500) return 'server';
  return 'generic';
}

function campusIcon(type: string): 'office-building-outline' | 'book-open-page-variant-outline' | 'flask-outline' | 'food-outline' | 'home-city-outline' | 'map-marker-outline' {
  if (type === 'LIBRARY') return 'book-open-page-variant-outline';
  if (type === 'LAB') return 'flask-outline';
  if (type === 'CANTEEN') return 'food-outline';
  if (type === 'DORM') return 'home-city-outline';
  if (type === 'BUILDING' || type === 'DEPARTMENT' || type === 'DEAN_OFFICE') {
    return 'office-building-outline';
  }
  return 'map-marker-outline';
}

function lessonTypeLabel(
  type: string,
  labels: { LECTURE: string; PRACTICE: string; LAB: string },
  fallback: string
): string {
  if (type === 'LECTURE') return labels.LECTURE;
  if (type === 'PRACTICE') return labels.PRACTICE;
  if (type === 'LAB') return labels.LAB;
  return fallback;
}

const styles = StyleSheet.create({
  screenContent: { flex: 1, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerCopy: { flex: 1, gap: 3 },
  headerActions: { flexDirection: 'row', gap: 8 },
  headerIconButton: {
    width: 44,
    height: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  keyboardArea: { flex: 1, gap: 10 },
  messageScroll: { flex: 1 },
  messageContent: { flexGrow: 1, gap: 16, paddingBottom: 8 },
  emptyConversation: { flex: 1, justifyContent: 'center', gap: 16 },
  emptyHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  aiIcon: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  promptChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  messageGroup: { gap: 8 },
  messageRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  assistantRow: { justifyContent: 'flex-start' },
  userRow: { justifyContent: 'flex-end' },
  messageIcon: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  messageBubble: { maxWidth: '88%', borderWidth: 1, paddingHorizontal: 14, paddingVertical: 11 },
  resultStack: { gap: 10, paddingLeft: 36 },
  statRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  progressCopy: { flex: 1, gap: 5 },
  debtRow: { gap: 6 },
  emptyDebt: { gap: 10 },
  sourceLine: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  sourceText: { flex: 1 },
  actionHeading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  actionTitle: { flex: 1 },
  actionButtons: { gap: 8 },
  confirmedResult: { gap: 4 },
  typingRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingVertical: 6 },
  composer: {
    minHeight: 58,
    maxHeight: 140,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    borderWidth: 1,
    padding: 7
  },
  composerInput: { flex: 1, maxHeight: 120, paddingHorizontal: 10, paddingVertical: 8 },
  sendButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  historyRoot: { flex: 1, paddingTop: 56, paddingHorizontal: 20, paddingBottom: 24 },
  historyHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 20 },
  historyTitle: { flex: 1 },
  historyStatus: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  historyList: { gap: 10, paddingBottom: 20 }
});
