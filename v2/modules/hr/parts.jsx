/* eslint-disable react/prop-types */
import React, { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { Appear, AttachField, Banner, Button, Card, Empty, Field, Header, Icon, ListRow, Screen, Sheet } from '../../ui';
import { describeFile } from './words';

/** Frame of every HR form. `problem` is why the last try was not sent (E21). */
export function FormScreen({ title, subtitle, onBack, problem, problemTitle, action, icon = 'send-outline', onSubmit, sending, children, sheets }) {
  const { t } = useT();
  // A retry that fails again leaves the same words: the banner eases in again
  // after each answer, so the person sees that the try was answered.
  const [answers, setAnswers] = useState(0);
  useEffect(() => { if (!sending) setAnswers((n) => n + 1); }, [sending]);
  return (
    <>
      <Screen
        header={<Header title={title} subtitle={subtitle} onBack={onBack} />}
        footer={<Button label={problem ? t('Send again') : action} icon={problem ? 'refresh' : icon} onPress={onSubmit} loading={sending} />}
      >
        {problem ? <Banner key={answers} tone="alert" title={problemTitle} body={problem === 'offline' ? t('Nothing is lost. Check your connection, then send it again.') : t('Nothing is lost. Try again. If it keeps happening, tell HR.')} /> : null}
        {children}
      </Screen>
      {sheets}
    </>
  );
}

/** Two fields side by side. */
export const Pair = ({ children }) => <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>{React.Children.map(children, (child) => React.cloneElement(child, { style: { flex: 1 } }))}</View>;

/**
 * Attachment slot, empty or filled. A chosen file eases into the slot; the
 * label stays put. Forms open empty, so nothing fades on the first paint.
 */
export const FileSlot = ({ file, need, onPick, onRemove, label, ...field }) => {
  const { t } = useT();
  const slot = <AttachField {...field} hint={need ? t('Needed · JPG, PNG or PDF') : undefined} file={describeFile(file, t, need ? t('Needed') : null)} onPress={onPick} onRemove={onRemove} />;
  return <Field label={label}>{file ? <Appear when={file.uri || file.name} rise={4}>{slot}</Appear> : slot}</Field>;
};

/** Two attachment slots. The second arrives with the first file. */
export function FileSlots({ need, error, file1, file2, onFile1, onFile2, onRemoveFile1, onRemoveFile2 }) {
  const { t } = useT();
  return (
    <View style={{ gap: SPACE.sm }}>
      <FileSlot label={t('Attachments')} need={need} file={file1} onPick={onFile1} onRemove={onRemoveFile1} error={error} />
      {file1 || file2 ? <Appear><FileSlot title={t('Add another file')} file={file2} onPick={onFile2} onRemove={onRemoveFile2} /></Appear> : null}
    </View>
  );
}

/** One list of choices in a sheet. `options`: [{ value, label, icon }]. */
export function ChoiceSheet({ visible, onClose, title, options, value, onSelect, emptyTitle }) {
  const lead = value || options[0]?.value;
  return (
    <Sheet visible={visible} onClose={onClose} title={title}>
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ padding: SPACE.gutter, paddingTop: SPACE.sm }}>
        {options.length ? (
          <Card flush>
            {options.map((option, i) => (
              <ListRow key={option.value} icon={option.icon} tone={option.value === lead ? 'brand' : 'neutral'} title={option.label} chevron={false} selected={option.value === value} end={option.value === value ? <Icon name="checkmark" size={20} c="accent" /> : null} last={i === options.length - 1} onPress={() => onSelect(option.value)} />
            ))}
          </Card>
        ) : <Empty icon="list-outline" title={emptyTitle} />}
      </ScrollView>
    </Sheet>
  );
}
