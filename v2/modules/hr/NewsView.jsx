/* eslint-disable react/prop-types */
import React from 'react';
import { View } from 'react-native';
import { useT } from '../../strings';
import { SPACE, useTheme } from '../../theme';
import { Button, Card, Empty, Header, ListRow, ModuleHeader, Screen, SectionHead, Status, Txt } from '../../ui';

/** E17. `groups`: [{ title, items: [{ id, icon, title, meta, fresh }] }]. `onBack` only where it is not a tab. */
export function NoticesView({ groups, onOpen, onBack }) {
  const { t } = useT();
  const fresh = groups.flatMap((group) => group.items).filter((item) => item.fresh).length;
  return (
    <Screen tabbed header={onBack ? <Header title={t('Notices')} onBack={onBack} /> : <ModuleHeader title={t('HR self-service')} subtitle={fresh ? t('{{count}} new notices', { count: fresh }) : t('Notices')} />}>
      {groups.map(({ title, items }) => (
        <React.Fragment key={title}>
          <SectionHead title={title} />
          <Card flush>
            {items.map((item, i) => (
              <ListRow key={item.id} icon={item.icon} tone={item.fresh ? 'brand' : 'neutral'} title={item.title} meta={item.meta} end={item.fresh ? <Status label={t('New')} tone="accent" style={{ alignSelf: 'center' }} /> : null} last={i === items.length - 1} onPress={() => onOpen(item)} />
            ))}
          </Card>
        </React.Fragment>
      ))}
      {groups.length ? null : <Empty icon="megaphone-outline" title={t('No notices yet')} body={t('News from HR is listed here.')} />}
    </Screen>
  );
}

/** E18. `body`: paragraphs. `file`: { name, meta }. */
export function NoticeView({ title, meta, body, file, onOpenFile, onBack }) {
  return (
    <Screen header={<Header title={title} subtitle={meta} onBack={onBack} />}>
      {body.length ? <Card style={{ gap: SPACE.md }}>{body.map((text) => <Txt key={text}>{text}</Txt>)}</Card> : null}
      {file ? <Card flush><ListRow icon="document-text-outline" title={file.name} meta={file.meta} onPress={onOpenFile} last /></Card> : null}
    </Screen>
  );
}

/** A large amount with a line above and, if given, one below. */
function Net({ label, amount, note }) {
  return (
    <Card style={{ gap: 4 }}>
      <Txt s="label" c="ink2">{label}</Txt>
      <Txt s="display">{amount}</Txt>
      {note ? <Txt s="bodyS" c="ink2">{note}</Txt> : null}
    </Card>
  );
}

/** E19. `latest`: { title, amount, paid }. `years`: [{ year, items: [{ id, month, paid, amount }] }]. */
export function PayslipsView({ latest, years, onOpen, onBack }) {
  const { t } = useT();
  return (
    <Screen header={<Header title={t('Payslips')} subtitle={t('Only you can see these')} onBack={onBack} />}>
      {latest ? <Net label={latest.title} amount={latest.amount} note={latest.paid} /> : <Empty icon="wallet-outline" title={t('No payslips yet')} body={t('Your payslip is listed here after payday.')} />}
      {years.map(({ year, items }) => (
        <React.Fragment key={year}>
          <SectionHead title={year} />
          <Card flush>
            {items.map((item, i) => <ListRow key={item.id} icon="wallet-outline" title={item.month} meta={item.paid} value={item.amount} last={i === items.length - 1} onPress={() => onOpen(item)} />)}
          </Card>
        </React.Fragment>
      ))}
    </Screen>
  );
}

/** Label and amount lines. DetailCard gives the label a third of the width, too little for "Social insurance". */
function Amounts({ rows }) {
  const { c } = useTheme();
  return (
    <Card flush style={{ paddingHorizontal: SPACE.lg }}>
      {rows.map(([label, value], i) => (
        <View key={label} accessible style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.lg, paddingVertical: SPACE.md, borderBottomWidth: i === rows.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
          <Txt s="bodyS" c="ink3" style={{ flex: 1 }}>{label}</Txt>
          <Txt s="bodyM">{value}</Txt>
        </View>
      ))}
    </Card>
  );
}

/** E20. `earnings` and `deductions`: [label, amount]. */
export function PayslipView({ title, paid, net, earnings, deductions, onDownload, onBack }) {
  const { t } = useT();
  return (
    <Screen header={<Header title={title} subtitle={paid} onBack={onBack} />} footer={<Button kind="secondary" label={t('Download PDF')} onPress={onDownload} />}>
      <Net label={t('Net pay')} amount={net} />
      <SectionHead title={t('Earnings')} />
      <Amounts rows={earnings} />
      {deductions.length ? (
        <>
          <SectionHead title={t('Deductions')} />
          <Amounts rows={deductions} />
        </>
      ) : null}
    </Screen>
  );
}
