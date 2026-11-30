import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type {
  LlmCompletion,
  LlmMessage,
  LlmProvider,
  LlmToolDefinition,
} from '../ai.types';
import { asRecord } from './provider-utils';

type Language = 'ru' | 'kk' | 'en';

@Injectable()
export class RulesProvider implements LlmProvider {
  async complete(
    messages: readonly LlmMessage[],
    _tools: readonly LlmToolDefinition[],
  ): Promise<LlmCompletion> {
    const lastUser = [...messages]
      .reverse()
      .find(({ role }) => role === 'user');
    const question = lastUser?.content ?? '';
    const language = detectLanguage(question);
    const toolResults = messages
      .slice(messages.findLastIndex(({ role }) => role === 'user') + 1)
      .filter(({ role }) => role === 'tool');

    if (toolResults.length) {
      return { text: formatResults(question, language, toolResults) };
    }

    const calls = routeIntent(question, language);
    return calls.length
      ? { toolCalls: calls }
      : { text: clarification(language) };
  }
}

export function routeIntent(
  question: string,
  language: Language = detectLanguage(question),
): Array<{ id: string; name: string; arguments: unknown }> {
  const text = question.toLocaleLowerCase();
  const call = (
    name: string,
    args: unknown = {},
  ): {
    id: string;
    name: string;
    arguments: unknown;
  } => ({ id: randomUUID(), name, arguments: args });
  const isExplicitApplication =
    /\b(prepare|create|submit|request|apply|order)\b/.test(text) ||
    /(подготов|состав|подай|оформ|закаж|өтініш дайында|өтініш бер|жасап бер)/u.test(
      text,
    );
  const certificate = /(certificate|справк|анықтама)/u.test(text);

  if (certificate && isExplicitApplication) {
    return [
      call('prepareApplication', {
        title: localized(
          language,
          'Заявление на получение справки',
          'Анықтама алу туралы өтініш',
          'Certificate request',
        ),
        body: localized(
          language,
          'Прошу выдать справку с места обучения.',
          'Оқу орнынан анықтама беруіңізді сұраймын.',
          'Please issue a certificate of enrollment.',
        ),
      }),
    ];
  }
  if (certificate) return [call('listDocumentTypes')];

  if (/(tomorrow|завтра|ертең)/u.test(text)) {
    return [call('getSchedule', { period: 'tomorrow' })];
  }
  if (/(this week|week|на недел|недел|апта|осы апта)/u.test(text)) {
    return [call('getSchedule', { period: 'week' })];
  }
  if (
    /(free time|free window|окн|свободн.*врем|бос уақыт|бос терез)/u.test(text)
  ) {
    return [call('getFreeWindows', { date: dateForQuestion(text) })];
  }
  if (/(today|сегодня|бүгін)/u.test(text)) {
    return [call('getSchedule', { period: 'today' })];
  }
  if (/(academic debt|debts|задолж|долг|қарыз|берешек)/u.test(text)) {
    return [call('getAcademicDebt')];
  }
  if (
    /(why|почему|неге).*(gpa|гпа|grade|оцен|балл)|((gpa|гпа).*(drop|fall|сниз|упал|түсті))/u.test(
      text,
    )
  ) {
    return [call('getGpa'), call('getGrades')];
  }
  if (/(gpa|гпа|орташа балл|grade point|академическ.*успеваем)/u.test(text)) {
    return [call('getGpa')];
  }
  if (/(grade|grades|mark|оцен|балл|баға|үлгерім)/u.test(text)) {
    return [call('getGrades')];
  }
  if (/(curriculum|учебн.*план|оқу жоспары|прогресс.*оқу|кредит)/u.test(text)) {
    return [call('getCurriculumProgress')];
  }
  if (/(my profile|мой профиль|менің профил|profile)/u.test(text)) {
    return [call('getProfile')];
  }
  if (
    /(where|где|қайда|campus|кампус|library|библиотек|кітапхана|canteen|столов|асхана)/u.test(
      text,
    )
  ) {
    return [
      call('searchCampus', {
        query: campusSearchTerm(text, question, language),
      }),
    ];
  }
  return [];
}

export function detectLanguage(text: string): Language {
  if (/[әғқңөұүһі]/iu.test(text)) return 'kk';
  return /[а-яё]/iu.test(text) ? 'ru' : 'en';
}

function formatResults(
  question: string,
  language: Language,
  toolMessages: readonly LlmMessage[],
): string {
  const results = toolMessages.map((message) => {
    try {
      return JSON.parse(message.content) as unknown;
    } catch {
      return {};
    }
  });
  const entries = results.map((value) => asRecord(value) ?? {});
  const byName = (name: string): Record<string, unknown> | undefined =>
    entries.find((entry) => entry.toolName === name);
  const schedule = byName('getSchedule')?.data;
  if (schedule !== undefined) return formatSchedule(schedule, language);
  const windows = byName('getFreeWindows')?.data;
  if (windows !== undefined) return formatWindows(windows, language);
  const gpa = asRecord(byName('getGpa')?.data);
  const grades = asRecord(byName('getGrades')?.data);
  if (gpa) return formatGpa(gpa, grades, language, question);
  if (grades) return formatGrades(grades, language);
  const debts = byName('getAcademicDebt')?.data;
  if (debts !== undefined) return formatDebts(debts, language);
  const curriculum = asRecord(byName('getCurriculumProgress')?.data);
  if (curriculum) return formatCurriculum(curriculum, language);
  const profile = asRecord(byName('getProfile')?.data);
  if (profile) return formatProfile(profile, language);
  const campus = byName('searchCampus')?.data;
  if (campus !== undefined) return formatCampus(campus, language);
  const documentTypes = byName('listDocumentTypes')?.data;
  if (documentTypes !== undefined) {
    return formatDocumentTypes(documentTypes, language);
  }
  const application = asRecord(byName('prepareApplication')?.data);
  if (application) {
    return `${localized(language, 'Подготовил черновик заявления. Проверьте данные и подтвердите отправку.', 'Өтініш жобасы дайын. Мәліметтерді тексеріп, жіберуді растаңыз.', 'I drafted the application. Review it and confirm before submitting.')}`;
  }
  return clarification(language, question);
}

function formatSchedule(value: unknown, language: Language): string {
  const lessons = Array.isArray(value) ? value : [];
  if (!lessons.length) {
    return localized(
      language,
      'По расписанию занятий нет.',
      'Кесте бойынша сабақ жоқ.',
      'There are no classes in the schedule.',
    );
  }
  const lines = lessons.slice(0, 12).map((entry) => {
    const occurrence = asRecord(entry) ?? {};
    const lesson = asRecord(occurrence.lesson) ?? occurrence;
    const subject = asRecord(lesson.subject);
    const classroom = asRecord(lesson.classroom);
    const date =
      typeof occurrence.date === 'string' ? `${occurrence.date}: ` : '';
    const time = `${display(lesson.startTime)}-${display(lesson.endTime)}`;
    const place = classroom
      ? `, ${display(classroom.building)} ${display(classroom.roomNumber)}`
      : '';
    return `${date}${time} ${display(subject?.name, localized(language, 'Занятие', 'Сабақ', 'Class'))}${place}`;
  });
  return `${localized(language, 'Ваше расписание:', 'Сабақ кестеңіз:', 'Your schedule:')}\n${lines.join('\n')}`;
}

function formatWindows(value: unknown, language: Language): string {
  const record = asRecord(value);
  const windows = Array.isArray(record?.windows) ? record.windows : [];
  if (!windows.length) {
    return localized(
      language,
      'Свободных окон по расписанию нет.',
      'Кестеде бос уақыт жоқ.',
      'There are no free windows in the schedule.',
    );
  }
  const lines = windows.map((entry) => {
    const window = asRecord(entry) ?? {};
    return `${display(window.startTime)}-${display(window.endTime)} (${display(window.durationMinutes, '0')} ${localized(language, 'мин.', 'мин.', 'min')})`;
  });
  return `${localized(language, 'Свободное время:', 'Бос уақыт:', 'Free windows:')}\n${lines.join('\n')}`;
}

function formatGpa(
  gpa: Record<string, unknown>,
  grades: Record<string, unknown> | undefined,
  language: Language,
  question: string,
): string {
  const trend = Array.isArray(gpa.trend) ? gpa.trend : [];
  const progression = trend
    .map((item) => asRecord(item))
    .filter((item) => item !== undefined)
    .map((item) => `${display(item.semesterNumber)}: ${display(item.gpa)}`)
    .join(', ');
  const gradeItems = asRecord(grades)?.items;
  const debtCount = Array.isArray(gradeItems)
    ? gradeItems.filter((entry) => asRecord(entry)?.status === 'FAILED').length
    : undefined;
  const prefix = localized(
    language,
    'Текущий GPA: ',
    'Қазіргі GPA: ',
    'Current GPA: ',
  );
  const earned = localized(
    language,
    'Заработано кредитов: ',
    'Жиналған кредиттер: ',
    'Credits earned: ',
  );
  let answer = `${prefix}${display(gpa.overallGpa)}. ${earned}${display(gpa.earnedCredits)}.`;
  if (progression)
    answer += ` ${localized(language, 'По семестрам: ', 'Семестрлер бойынша: ', 'By semester: ')}${progression}.`;
  if (debtCount !== undefined) {
    answer += ` ${localized(language, 'Незачтённых предметов: ', 'Қарыз пәндер: ', 'Failed subjects: ')}${debtCount}.`;
  }
  if (/(why|почему|неге)/iu.test(question)) {
    const failedSubjects = Array.isArray(gradeItems)
      ? gradeItems
          .filter((entry) => asRecord(entry)?.status === 'FAILED')
          .map((entry) => asRecord(asRecord(entry)?.subject)?.name)
          .filter((name): name is string => typeof name === 'string')
      : [];
    if (failedSubjects.length) {
      answer += ` ${localized(language, 'Незачтённые предметы: ', 'Қарыз пәндер: ', 'Failed subjects: ')}${failedSubjects.slice(0, 5).join(', ')}.`;
    } else {
      answer += ` ${localized(language, 'Тренд показывает динамику по семестрам, но имеющихся данных недостаточно, чтобы установить одну причину изменения.', 'Тренд семестрлер бойынша динамиканы көрсетеді, бірақ өзгерістің нақты бір себебін анықтауға дерек жеткіліксіз.', 'The trend shows semester-by-semester change, but the available data does not establish a single cause.')}`;
    }
  }
  return answer;
}

function formatDebts(value: unknown, language: Language): string {
  const debts = Array.isArray(value) ? value : [];
  if (!debts.length) {
    return localized(
      language,
      'Академических задолженностей нет.',
      'Академиялық қарыз жоқ.',
      'You have no academic debts.',
    );
  }
  const names = debts
    .map((entry) => asRecord(entry)?.name)
    .filter((name): name is string => typeof name === 'string');
  return `${localized(language, 'Академические задолженности:', 'Академиялық қарыздар:', 'Academic debts:')} ${names.join(', ')}.`;
}

function formatCurriculum(
  value: Record<string, unknown>,
  language: Language,
): string {
  const progress = asRecord(value.progress) ?? value;
  return localized(
    language,
    `Выполнено ${display(progress.earnedCredits, '0')} из ${display(progress.totalCredits, '0')} кредитов (${display(progress.percent, '0')}%).`,
    `${display(progress.totalCredits, '0')} кредиттің ${display(progress.earnedCredits, '0')}-і орындалды (${display(progress.percent, '0')}%).`,
    `${display(progress.earnedCredits, '0')} of ${display(progress.totalCredits, '0')} curriculum credits completed (${display(progress.percent, '0')}%).`,
  );
}

function formatProfile(
  value: Record<string, unknown>,
  language: Language,
): string {
  const program = asRecord(value.program);
  const group = asRecord(value.group);
  return localized(
    language,
    `${display(value.fullName, '')}: группа ${display(group?.name)}, программа ${display(program?.name)}, курс ${display(value.course)}.`,
    `${display(value.fullName, '')}: топ ${display(group?.name)}, бағдарлама ${display(program?.name)}, курс ${display(value.course)}.`,
    `${display(value.fullName, '')}: group ${display(group?.name)}, ${display(program?.name)}, year ${display(value.course)}.`,
  );
}

function formatGrades(
  value: Record<string, unknown>,
  language: Language,
): string {
  const items = Array.isArray(value.items) ? value.items : [];
  if (!items.length) {
    return localized(
      language,
      'Оценок пока нет.',
      'Әзірге бағалар жоқ.',
      'No grades are available yet.',
    );
  }
  const lines = items.slice(0, 10).map((entry) => {
    const item = asRecord(entry) ?? {};
    const subject = asRecord(item.subject);
    const grades = Array.isArray(item.grades) ? item.grades : [];
    const scores = grades.map((grade) => {
      const score = asRecord(grade) ?? {};
      return `${display(score.type, '')}: ${display(score.score, '—')}/${display(score.maxScore, '—')}`;
    });
    return `${display(subject?.name, localized(language, 'Предмет', 'Пән', 'Subject'))}: ${scores.join(', ') || localized(language, 'оценок пока нет', 'бағалар әзірге жоқ', 'no grades yet')}`;
  });
  return `${localized(language, 'Ваши оценки:', 'Бағаларыңыз:', 'Your grades:')}\n${lines.join('\n')}`;
}

function formatCampus(value: unknown, language: Language): string {
  const objects = Array.isArray(value) ? value : [];
  if (!objects.length) {
    return localized(
      language,
      'По этому запросу ничего не найдено на кампусе.',
      'Бұл сұрау бойынша кампуста ештеңе табылмады.',
      'No campus locations matched that search.',
    );
  }
  return objects
    .slice(0, 8)
    .map((entry) => {
      const object = asRecord(entry) ?? {};
      const details = [object.location, object.workingHours]
        .filter((item): item is string => typeof item === 'string')
        .join(', ');
      return `${display(object.name, '')}${details ? ` — ${details}` : ''}`;
    })
    .join('\n');
}

function formatDocumentTypes(value: unknown, language: Language): string {
  const types = Array.isArray(value) ? value : [];
  if (!types.length) {
    return localized(
      language,
      'Виды справок пока не указаны. Уточните доступность в деканате.',
      'Анықтама түрлері әзірге көрсетілмеген. Деканаттан нақтылаңыз.',
      'No document types are listed yet. Please check with the dean’s office.',
    );
  }
  const names = types
    .map((entry) => asRecord(entry)?.name)
    .filter((name): name is string => typeof name === 'string');
  return `${localized(language, 'Доступные виды документов:', 'Қолжетімді құжат түрлері:', 'Available document types:')} ${names.join(', ')}. ${localized(language, 'Чтобы подготовить заявление, попросите меня составить его.', 'Өтініш дайындау үшін оны құрастыруды сұраңыз.', 'Ask me to draft an application if you want to request one.')}`;
}

function extractCampusQuery(question: string, language: Language): string {
  const cleaned = question
    .replace(
      /where is|where can i find|где находится|где найти|қайда орналасқан/giu,
      '',
    )
    .replace(
      /^(what is|tell me about|where is|find|где|покажи|найди|қайда)\s+/iu,
      '',
    )
    .replace(/^(the|a|an|мне нужен|мне нужна|маған)\s+/iu, '')
    .replace(/on campus|на кампусе|кампуста/giu, '')
    .replace(/[?!.,;:]+$/gu, '')
    .trim();
  return cleaned || localized(language, 'campus', 'кампус', 'campus');
}

function campusSearchTerm(
  text: string,
  question: string,
  language: Language,
): string {
  if (/(library|библиотек|кітапхана)/u.test(text)) return 'library';
  if (/(canteen|столов|асхана)/u.test(text)) return 'canteen';
  if (/(dean|деканат)/u.test(text)) return 'dean office';
  if (/(dorm|общежит|жатақхана)/u.test(text)) return 'dormitory';
  return extractCampusQuery(question, language);
}

function dateForQuestion(text: string): string {
  const date = new Date();
  if (/(tomorrow|завтра|ертең)/u.test(text))
    date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function clarification(language: Language, question?: string): string {
  if (
    question &&
    /(how|как|қалай)/iu.test(question) &&
    /certificate|справк|анықтама/iu.test(question)
  ) {
    return localized(
      language,
      'Уточните, нужно ли найти виды справок или подготовить заявление на справку.',
      'Анықтама түрлерін іздеу керек пе, әлде анықтамаға өтініш дайындау керек пе?',
      'Would you like to see available certificate types or have me draft a request?',
    );
  }
  return localized(
    language,
    'Могу помочь с расписанием, оценками, GPA, учебным планом, задолженностями и информацией о кампусе. Что именно вас интересует?',
    'Кесте, бағалар, GPA, оқу жоспары, академиялық қарыздар және кампус туралы ақпарат бойынша көмектесе аламын. Нақты не білгіңіз келеді?',
    'I can help with your schedule, grades, GPA, curriculum, academic debts, and campus information. What would you like to know?',
  );
}

function localized(
  language: Language,
  ru: string,
  kk: string,
  en: string,
): string {
  return language === 'ru' ? ru : language === 'kk' ? kk : en;
}

function display(value: unknown, fallback = '—'): string {
  return typeof value === 'string' || typeof value === 'number'
    ? String(value)
    : fallback;
}
