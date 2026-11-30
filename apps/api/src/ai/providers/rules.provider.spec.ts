import { RulesProvider } from './rules.provider';

describe('RulesProvider', () => {
  const provider = new RulesProvider();

  it.each([
    ['what do I have tomorrow?', 'getSchedule'],
    ['what are my debts?', 'getAcademicDebt'],
    ['why did my GPA drop?', 'getGpa'],
    ['how do I get a certificate?', 'listDocumentTypes'],
  ])('routes "%s" to %s', async (question, expectedTool) => {
    const result = await provider.complete(
      [{ role: 'user', content: question }],
      [],
    );
    expect(result.toolCalls?.map(({ name }) => name)).toContain(expectedTool);
  });

  it('also loads grades to answer a GPA change question', async () => {
    const result = await provider.complete(
      [{ role: 'user', content: 'why did my GPA drop?' }],
      [],
    );
    expect(result.toolCalls?.map(({ name }) => name)).toEqual([
      'getGpa',
      'getGrades',
    ]);
  });
});
