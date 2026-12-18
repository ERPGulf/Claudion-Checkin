/**
 * Made-up content of the cards that have no server side yet. Shown only in
 * builds with SAMPLE_DATA; Home leaves these parts out of a release.
 */
export default function sample(t) {
  return {
    notice: { title: t('Office closed 17 Dec'), meta: t('Notice from HR · maintenance') },
    assistant: {
      subtitle: t('Answers from your ERPNext data'),
      questions: [t('Which invoices are overdue this week?'), t('Which items are below reorder level?')],
      short: t('Ask about your business'),
    },
    implementor: {
      subtitle: t('3 due today · 1 overdue'),
      short: t('3 due today · 1 overdue'),
      tasks: [
        { level: 'high', title: t('Send the revised BOQ'), meta: t('Desert Rose Trading · due 13:00'), soon: true },
        { level: 'medium', title: t('Approve the UAT sign-off'), meta: t('Gulf Star Foods · due 17:00') },
      ],
      overdue: { id: 'TASK-2026-00418', title: t('Overdue · Confirm HVAC supplier quote'), meta: t('Al Malqa Clinic · was due 14 Dec') },
    },
    stock: { subtitle: t('Main warehouse · shelf A-04'), short: t('Main warehouse') },
    twofactor: {
      subtitle: t('3 accounts · codes locked'),
      short: t('1 sign-in request'),
      request: { id: 'req-1', title: t('Sign-in request · ERPNext'), meta: t('Chrome on Windows · Riyadh · just now') },
    },
  };
}
