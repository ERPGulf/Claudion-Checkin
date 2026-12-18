/* eslint-disable react/prop-types */
import React from 'react';
import { ScrollView, View } from 'react-native';
import { useT } from '../../strings';
import { SPACE } from '../../theme';
import { AttachField, Banner, Button, Card, Empty, Header, Icon, ListRow, Screen, Sheet } from '../../ui';
import { describeFile } from './words';

/** Frame of every HR form. `problem` is why the last try was not sent (E21). */
export function FormScreen({ title, subtitle, onBack, problem, problemTitle, action, icon = 'send-outline', onSubmit, sending, children, sheets }) {
  const { t } = useT();
  return (
    <>
      <Screen
        header={<Header title={title} subtitle={subtitle} onBack={onBack} />}
        footer={<Button label={problem ? t('Send again') : action} icon={problem ? 'refresh' : icon} onPress={onSubmit} loading={sending} />}
      >
        {problem ? <Banner tone="alert" title={problemTitle} body={problem === 'offline' ? t('Nothing is lost. Check your connection, then send it again.') : t('Nothing is lost. Try again. If it keeps happening, tell HR.')} /> : null}
        {children}
      </Screen>
      {sheets}
    </>
  );
}

/** Two fields side by side. */
export const Pair = ({ children }) => <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>{React.Children.map(children, (child) => React.cloneElement(child, { style: { flex: 1 } }))}</View>;

/** Attachment slot, empty or filled. */
export const FileSlot = ({ file, need, onPick, onRemove, ...field }) => {
  const { t } = useT();
  return <AttachField {...field} hint={need ? t('Needed · JPG, PNG or PDF') : undefined} file={describeFile(file, t, need ? t('Needed') : null)} onPress={onPick} onRemove={onRemove} />;
};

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
