/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import useQrCode from '../../../hooks/useQrCode';
import useShortcutData from '../../../hooks/useShortcutData';
import { selectEmployeeCode } from '../../../redux/Slices/UserSlice';
import { getShortcut1, getShortcut2, getShortcut3 } from '../../../services/api/records.service';
import { useT } from '../../strings';
import { describeDocument } from './documents';
import { DocumentsView, DocumentView, MyQrView } from './DocumentsView';

/** The three documents a company can set up, by slot. */
const FETCH = { 1: getShortcut1, 2: getShortcut2, 3: getShortcut3 };

function useDocument(slot) {
  const { t, language } = useT();
  const employeeCode = useSelector(selectEmployeeCode);
  const { data, title, loading, error, retry } = useShortcutData(employeeCode, FETCH[slot]);
  return { slot, loading, failed: error, retry, title, doc: error ? null : describeDocument(data, title, t, language) };
}

export default function Documents({ navigation, tabbed }) {
  const slots = [useDocument(1), useDocument(2), useDocument(3)];
  const failed = slots.filter((slot) => slot.failed);
  return (
    <DocumentsView
      documents={slots.filter(({ doc }) => doc).map(({ slot, doc }) => ({ ...doc, slot }))}
      loading={slots.some((slot) => slot.loading)}
      failed={failed.length > 0}
      onRetry={() => failed.forEach((slot) => slot.retry())}
      onRefresh={() => slots.forEach((slot) => slot.retry())}
      onBack={tabbed ? undefined : navigation.goBack}
      onOpen={({ slot, title }) => navigation.navigate('HR document', { slot, title })}
    />
  );
}

/** Opened with { slot: 1 | 2 | 3, title? }. The title shows while the fields load. */
export function Document({ navigation, route, slot = route.params?.slot }) {
  const { t } = useT();
  const { doc, loading, failed, retry, title } = useDocument(slot);
  return <DocumentView title={loading ? route.params?.title || t('Document') : title} doc={doc} loading={loading} failed={failed} onRetry={retry} onBack={navigation.goBack} />;
}

/** 1.x has one route per document; other screens still open them by that name. */
const fixed = (slot) => function Shortcut(props) { return <Document {...props} slot={slot} />; };
export const Shortcut1 = fixed(1);
export const Shortcut2 = fixed(2);
export const Shortcut3 = fixed(3);

export function MyQr({ navigation }) {
  const { imageUrl, employee, fullname, loading, error, retry } = useQrCode();
  // The address came back, but the picture behind it did not load.
  const [broken, setBroken] = useState(false);
  return (
    <MyQrView
      image={imageUrl}
      name={fullname}
      employeeCode={employee}
      loading={loading}
      failed={!loading && (error || broken)}
      onRetry={() => { setBroken(false); retry(); }}
      onImageError={() => setBroken(true)}
      onBack={navigation.goBack}
    />
  );
}
