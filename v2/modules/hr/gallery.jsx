/** Design code -> element, with fixed data. Used by the preview tool and tests. */
import React from 'react';
import Frame from '../../gallery/Frame';
import { useT } from '../../strings';
import { ComplaintFormView } from './ComplaintFormView';
import { describeDocument } from './documents';
import { DocumentsView, DocumentView, MyQrView } from './DocumentsView';
import { ExpenseFormView } from './ExpenseFormView';
import { LeaveFormView } from './LeaveFormView';
import { LoanFormView } from './LoanFormView';
import { NoticesView, NoticeView, PayslipsView, PayslipView } from './NewsView';
import { OverviewView } from './OverviewView';
import { describe, describeDetail, NEW_REQUESTS } from './requests';
import { NewRequestSheet, RequestDetailView, RequestsView } from './RequestsView';
import { ResignFormView, ResignSentView } from './ResignFormView';
import { sampleBalance, sampleDocuments, sampleForms, sampleNotices, samplePayslips, sampleRequests, sampleSteps, SAMPLE_QR } from './sample';
import { HR_TABS } from './tabs';

const noop = () => {};

/** A gallery entry whose sample text follows the language. */
const form = (View, props) => function Entry() {
  const { language } = useT();
  return <Frame person="sara"><View onBack={noop} onRemoveFile={noop} onRemoveFile1={noop} {...props(sampleForms(language))} /></Frame>;
};

const expense = (s) => ({ date: '2026-12-13', type: s.expenseType, types: [s.expenseType], amount: '320.00', description: s.expenseText, file: s.receipt });
const resign = (s) => ({ lastDay: true, date: '2027-01-31', reason: s.resignReason, file1: s.letter });

const NOW = new Date(2026, 11, 15);

const useRows = () => {
  const { t, language } = useT();
  return sampleRequests(language).map(([kind, item]) => describe(kind, item, t, language));
};

function Overview({ asking }) {
  const { t } = useT();
  return (
    <Frame person="sara" tabs={HR_TABS} active="HR overview">
      <OverviewView rows={useRows()} balance={sampleBalance(t)} onBalance={noop} employeeCode="HR-EMP-00214" payslip={t('November')} onNew={noop} onOpen={noop} onQr={noop} onPayslips={noop} sheets={<NewRequestSheet visible={!!asking} types={NEW_REQUESTS} onClose={noop} onPick={noop} />} />
    </Frame>
  );
}

function Requests() {
  return (
    <Frame person="sara" tabs={HR_TABS} active="HR requests">
      <RequestsView tabbed rows={useRows()} tab="all" onTab={noop} onNew={noop} onOpen={noop} now={NOW} />
    </Frame>
  );
}

function Detail() {
  const { t, language } = useT();
  const detail = describeDetail(useRows()[0], t, language, '');
  return <Frame person="sara"><RequestDetailView {...detail} sent={t('Sent {{when}}', { when: t('13 Dec, 11:20') })} steps={sampleSteps(t)} onBack={noop} /></Frame>;
}

const useDocuments = () => {
  const { t, language } = useT();
  return sampleDocuments(language).map(({ title, data }, i) => ({ ...describeDocument(data, title, t, language, NOW), slot: i + 1 }));
};

const Documents = () => <Frame person="sara" tabs={HR_TABS} active="HR documents"><DocumentsView documents={useDocuments()} onOpen={noop} /></Frame>;

function Passport() {
  const doc = useDocuments()[0];
  return <Frame person="sara"><DocumentView title={doc.title} doc={doc} onBack={noop} /></Frame>;
}

function MyQr() {
  const { t } = useT();
  return <Frame person="sara"><MyQrView image={SAMPLE_QR} name={t('Sara Al-Amri')} employeeCode="HR-EMP-00214" onBack={noop} /></Frame>;
}

/** A gallery entry from sample data that needs words of the app. */
const news = (View, props, frame) => function Entry() {
  const { t, language } = useT();
  return <Frame person="sara" {...frame}><View onBack={noop} onOpen={noop} {...props(language, t)} /></Frame>;
};

export default {
  E1: Overview,
  E2: <Overview asking />,
  E3: Requests,
  E4: Detail,
  E5: form(LeaveFormView, (s) => ({ type: s.leaveTypes[0], types: s.leaveTypes, from: '2026-12-21', to: '2026-12-24', reason: s.leaveReason })),
  E6: form(LeaveFormView, (s) => ({ type: '', types: s.leaveTypes, typeOpen: true })),
  E7: form(LeaveFormView, (s) => ({ type: 'Remote', types: s.leaveTypes, from: '2026-12-16', to: '2026-12-16', remote: true, agreed: true, reason: s.remoteReason })),
  E8: form(ExpenseFormView, expense),
  E9: form(LoanFormView, (s) => ({ product: s.loan, products: [s.loan], amount: '12,000', monthly: '1,000', reason: s.loanReason, file1: s.idCopy })),
  E10: form(ComplaintFormView, (s) => ({ message: s.complaint })),
  E11: form(ResignFormView, resign),
  E12: form(ResignFormView, (s) => ({ ...resign(s), asking: true })),
  E13: <Frame person="sara"><ResignSentView lastDay reference="HR-RES-2026-0031" date="2027-01-31" sentAt="2026-12-15 14:40:00" onDone={noop} /></Frame>,
  E14: Documents,
  E15: Passport,
  E16: MyQr,
  E17: news(NoticesView, (...a) => ({ groups: sampleNotices(...a) }), { tabs: HR_TABS, active: 'HR notices' }),
  E18: news(NoticeView, (...a) => ({ ...sampleNotices(...a)[0].items[0], onOpenFile: noop })),
  E19: news(PayslipsView, samplePayslips),
  E20: news(PayslipView, (...a) => samplePayslips(...a).years[0].items[0].slip),
  E21: form(ExpenseFormView, (s) => ({ ...expense(s), problem: 'offline' })),
};
