import { formatDay } from '../../format';
import { money } from './requests';
import { longMonths } from './words';

/**
 * Made-up HR data for the gallery and for sample-data builds. Text a server
 * would send exists in both languages here, because the pictures are in both.
 */
const both = (language) => (en, ar) => (language === 'ar' ? ar : en);

export function sampleForms(language) {
  const say = both(language);
  return {
    leaveTypes: [say('Annual leave', 'إجازة سنوية'), say('Casual leave', 'إجازة عارضة'), say('Sick leave', 'إجازة مرضية'), 'Remote', say('Leave without pay', 'إجازة بدون راتب')],
    leaveReason: say('Family visit in Abha.', 'زيارة عائلية في أبها.'),
    remoteReason: say('Furniture delivery at home.', 'توصيل أثاث إلى المنزل.'),
    expenseType: say('Travel', 'سفر'),
    expenseText: say('Taxi to the client site and back.', 'سيارة أجرة إلى موقع العميل ذهابًا وإيابًا.'),
    receipt: { name: 'Receipt-13-Dec.jpg', size: 1.2 * 1024 * 1024 },
    loan: say('Personal loan', 'قرض شخصي'),
    loanReason: say('Moving to a new apartment.', 'الانتقال إلى شقة جديدة.'),
    idCopy: { name: 'ID-copy.pdf', size: 310 * 1024 },
    complaint: say('The air conditioning on the second floor hasn’t worked since Sunday.', 'لا يعمل التكييف في الطابق الثاني منذ يوم الأحد.'),
    resignReason: say('I’m moving to another city with my family.', 'سأنتقل إلى مدينة أخرى مع عائلتي.'),
    letter: { name: 'Resignation-letter.pdf', size: 180 * 1024 },
  };
}

export function sampleRequests(language) {
  const say = both(language);
  const currency = 'SAR';
  return [
    ['leave', { name: 'HR-LAP-2026-00031', leave_type: say('Annual leave', 'إجازة سنوية'), from_date: '2026-12-21', to_date: '2026-12-24', total_leave_days: 4, reason: say('Family visit in Abha.', 'زيارة عائلية في أبها.'), posting_date: '2026-12-13', status: 'Open' }],
    ['expense', { id: 'HR-EXP-2026-00052', expense_date: '2026-12-12', expense_type: say('Travel', 'سفر'), amount: 320, currency, status: 'Draft' }],
    ['expense', { id: 'HR-EXP-2026-00051', expense_date: '2026-12-02', expense_type: say('Taxi', 'سيارة أجرة'), amount: 86, currency, status: 'Approved' }],
    ['expense', { id: 'HR-EXP-2026-00047', expense_date: '2026-11-18', expense_type: say('Client lunch', 'غداء مع عميل'), amount: 185, currency, status: 'Paid' }],
    ['leave', { name: 'HR-LAP-2026-00027', leave_type: say('Sick leave', 'إجازة مرضية'), from_date: '2026-11-10', to_date: '2026-11-10', total_leave_days: 1, posting_date: '2026-11-10', status: 'Approved' }],
    ['loan', { name: 'ACC-LOAP-2026-00004', loan_product: say('Personal loan', 'قرض شخصي'), loan_amount: 12000, repayment_amount: 1000, currency, posting_date: '2026-11-03', status: 'Rejected' }],
  ];
}

export const sampleBalance = (t) => [{ label: t('Annual'), days: 12 }, { label: t('Sick'), days: 9 }];

export const sampleSteps = (t) => [
  { icon: 'checkmark', tone: 'ok', title: t('Request sent'), meta: t('By you'), time: t('13 Dec') },
  { icon: 'person-outline', tone: 'warn', title: t('With Khalid Nasser'), meta: t('Your manager decides first'), time: t('Now') },
  { icon: 'shield-checkmark-outline', title: t('HR confirms'), meta: t('After your manager') },
];

/** Three documents as the server sends them: { title, data }. */
export function sampleDocuments(language) {
  const say = both(language);
  return [
    { title: say('Passport', 'جواز السفر'), data: { number: 'X0000000', full_name: say('Sara Al-Amri', 'سارة العمري'), issued: '2022-01-09', expires: '2027-01-08', issued_in: say('Riyadh', 'الرياض') } },
    { title: say('Residence permit', 'رخصة الإقامة'), data: { number: '0000000000', expires: '2027-09-14' } },
    { title: say('Health insurance', 'التأمين الصحي'), data: { number: 'HI-000000', expires: '2026-11-30' } },
  ];
}

/** Reads "SAMPLE CODE - NOT A REAL EMPLOYEE". */
export const SAMPLE_QR = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAOgAAADoAQMAAADfZzo7AAAABlBMVEX///8IQEjTrwRhAAABAklEQVR42uWZWw6EQAgE+/6XxmRnaBr3BuWoiVL6IfJWdZakdVwpkEpHMjCkRHreOvi9pdD0t9f57h+jYlONR6td/c8XONRxa22vWMehvezdI4rFodZI2IDWFYx2/Kq+UZGYefTKRy8nPd94BqV+bZciNfYOo52Nd67qp3C0wthlXVSBqTWSFjHOzqJ9ameOSCYgdRzbvaLrEhq1G/cnbxd3ycmidR17df81ZkCjiiK6puSWGyoYdch21lJUnzyamlDOut5dBYRG1yhletLqJTk05nb7JMIdis5cJ/RRMRdAUhvDTAWKTKdx6ty1ptMgGlbdjbKn1UA6/1WyWyrtWEehD1+8Q3Qw3dZcAAAAAElFTkSuQmCC';

/** Notices by age, as NoticesView shows them. */
export function sampleNotices(language, t) {
  const say = both(language);
  const hr = say('HR', 'الموارد البشرية');
  const meta = (from, date, weekday) => `${from} · ${formatDay(date, language, { weekday })}`;
  return [
    { title: t('This week'), items: [
      { id: 'n4', icon: 'megaphone-outline', fresh: true, title: say('Office closed on 17 Dec', 'المكتب مغلق يوم 17 ديسمبر'), meta: meta(hr, '2026-12-13', true), file: { name: 'Maintenance-plan.pdf', meta: t('{{size}} · tap to open', { size: t('{{size}} KB', { size: 96 }) }) }, body: [
        say('Head office is closed on Thursday 17 December for maintenance. Al Yasmin and Al Malqa sites work as usual.', 'يُغلق المكتب الرئيسي يوم الخميس 17 ديسمبر لأعمال الصيانة. يعمل موقعا الياسمين والملقا كالمعتاد.'),
        say('If you’re on shift that day, your supervisor will confirm your hours by 22 December.', 'إذا كانت لديك وردية في ذلك اليوم، فسيؤكد مشرفك ساعاتك قبل 22 ديسمبر.'),
      ] },
      { id: 'n3', icon: 'calendar-outline', title: say('Payroll moves to 24 December', 'صرف الرواتب ينتقل إلى 24 ديسمبر'), meta: meta(say('Finance', 'المالية'), '2026-12-14', true), body: [say('December salaries are paid on Thursday 24 December.', 'تُصرف رواتب ديسمبر يوم الخميس 24 ديسمبر.')] },
    ] },
    { title: t('Earlier'), items: [
      { id: 'n2', icon: 'megaphone-outline', title: say('New parking areas', 'مواقف سيارات جديدة'), meta: meta(say('Facilities', 'المرافق'), '2026-12-02'), body: [say('You can park behind the head office from today.', 'يمكنك الوقوف خلف المكتب الرئيسي ابتداءً من اليوم.')] },
      { id: 'n1', icon: 'shield-checkmark-outline', title: say('Health insurance cards', 'بطاقات التأمين الصحي'), meta: meta(hr, '2026-11-25'), body: [say('New cards are ready. Collect yours from HR.', 'البطاقات الجديدة جاهزة. استلم بطاقتك من الموارد البشرية.')] },
    ] },
  ];
}

/** Payslips as PayslipsView shows them; `slip` is what PayslipView needs. */
export function samplePayslips(language, t) {
  const currency = 'SAR';
  const pay = (value) => value.toFixed(2).replace(/\B(?=(\d{3})+\.)/g, ',');
  const items = [['2026-11-26', 625], ['2026-10-27', 625], ['2026-09-27', 1075], ['2026-08-27', 625]].map(([date, overtime]) => {
    const earned = [['Basic salary', 8500], ['Housing', 2125], ['Transport', 850], ['Overtime', overtime]];
    const net = earned.reduce((sum, [, value]) => sum + value, -860);
    const day = formatDay(date, language);
    const month = longMonths(day).split(' ')[1];
    const slip = { title: `${month} 2026`, paid: t('Paid on {{date}}', { date: day }), net: money(net, currency, t), earnings: earned.map(([label, value]) => [t(label), pay(value)]), deductions: [[t('Social insurance'), pay(860)]] };
    return { id: date, month, paid: t('Paid {{date}}', { date: day }), amount: money(net, '', t), slip };
  });
  return { latest: { title: items[0].slip.title, paid: items[0].slip.paid, amount: items[0].slip.net }, years: [{ year: '2026', items }] };
}
