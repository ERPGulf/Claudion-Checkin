/* eslint-disable react/prop-types */
import React, { useState } from 'react';
import { Animated, View } from 'react-native';
import { useT } from '../../strings';
import { RADIUS, SPACE } from '../../theme';
import { Banner, Bone, Card, DetailCard, Empty, Header, ListRow, LoadError, ModuleHeader, Reveal, Screen, SkeletonList, Status, Txt, useEnter } from '../../ui';

/** E14. `documents`: describeDocument() results with a `slot`. `onBack` only where it is not a tab. */
export function DocumentsView({ documents, loading, failed, onRetry, onRefresh, onOpen, onBack }) {
  const { t } = useT();
  const soon = documents.filter((doc) => doc.state?.days != null).sort((a, b) => a.state.days - b.state.days)[0];
  const ready = !loading && !failed;
  return (
    <Screen tabbed header={onBack ? <Header title={t('Documents')} onBack={onBack} /> : <ModuleHeader title={t('HR self-service')} subtitle={ready && documents.length ? t('{{count}} documents', { count: documents.length }) : t('Documents')} />} onRefresh={onRefresh}>
      {soon ? <Banner tone="warn" title={soon.state.days ? t('{{name}} expires in {{count}} days', { name: soon.title, count: soon.state.days }) : t('{{name}} expires today', { name: soon.title })} body={t('Ask HR how to renew it.')} /> : null}
      {loading ? <SkeletonList rows={3} /> : null}
      {!loading && documents.length ? (
        <Reveal>
          <Card flush>
            {documents.map((doc, i) => (
              <ListRow key={doc.slot} icon={doc.icon} title={doc.title} meta={doc.meta} end={doc.state && !doc.state.quiet ? <Status label={doc.state.label} tone={doc.state.tone} style={{ alignSelf: 'center' }} /> : null} last={i === documents.length - 1} onPress={() => onOpen(doc)} />
            ))}
          </Card>
        </Reveal>
      ) : null}
      {failed ? <LoadError title={documents.length ? t('Some documents didn’t load') : undefined} onRetry={onRetry} /> : null}
      {ready && !documents.length ? <Reveal><Empty icon="folder-open-outline" title={t('No documents yet')} body={t('HR adds your documents. Ask them if something is missing.')} /></Reveal> : null}
      {documents.length && !loading ? <Reveal><Txt s="bodyS" c="ink3">{t('HR keeps these up to date. Tell HR if something is wrong.')}</Txt></Reveal> : null}
    </Screen>
  );
}

/** E15. `doc` is null when there is nothing to show. */
export function DocumentView({ title, doc, loading, failed, onRetry, onBack }) {
  const { t } = useT();
  return (
    <Screen header={<Header title={title} onBack={onBack} />}>
      {loading ? <SkeletonList rows={4} /> : (
        <Reveal style={{ gap: SPACE.lg }}>
          {failed ? <LoadError onRetry={onRetry} /> : !doc ? (
            <Empty icon="folder-open-outline" title={t('Nothing here yet')} body={t('HR adds your documents. Ask them if something is missing.')} />
          ) : (
            <>
              {doc.state ? <Status label={doc.state.label} tone={doc.state.tone} /> : null}
              <DetailCard rows={doc.rows.map(({ label, value, code, tone }) => [label, code ? <Txt key={label} s="monoM" ltr>{value}</Txt> : tone ? <Txt key={label} s="bodyM" c={tone}>{value}</Txt> : value])} />
              <Txt s="bodyS" c="ink3">{t('HR keeps this up to date. Tell HR if something is wrong.')}</Txt>
            </>
          )}
        </Reveal>
      )}
    </Screen>
  );
}

const QR = 225;

/**
 * The code fades in when its picture has arrived, not when its address did.
 * It also fades in on mount, so a missed load event can never leave it hidden.
 * Opacity only, so it is kept under reduced motion.
 */
function QrImage({ uri, label, onError }) {
  const [loaded, setLoaded] = useState(false);
  const opacity = useEnter(loaded, 220);
  return <Animated.Image source={{ uri }} onLoad={() => setLoaded(true)} onError={onError} resizeMode="contain" accessibilityRole="image" accessibilityLabel={label} style={{ width: QR, height: QR, maxWidth: '100%', opacity }} />;
}

/** E16. The plate stays white in dark mode, or scanners cannot read the code. */
export function MyQrView({ image, name, employeeCode, loading, failed, onRetry, onImageError, onBack }) {
  const { t } = useT();
  return (
    <Screen header={<Header title={t('My QR code')} subtitle={t('Show it when someone asks to scan you')} onBack={onBack} />}>
      {failed ? <LoadError title={t('Your code didn’t load')} body={t('Try again. If it still doesn’t load, ask HR to make your code.')} onRetry={onRetry} /> : (
        <>
          <Card style={{ padding: SPACE.gutter, gap: SPACE.gutter }}>
            <View style={{ alignItems: 'center', justifyContent: 'center', padding: SPACE.gutter, borderRadius: RADIUS.toast, backgroundColor: '#FFFFFF' }}>
              {loading ? <Bone width={QR} height={QR} radius={RADIUS.control} /> : <QrImage uri={image} label={t('Your QR code')} onError={onImageError} />}
            </View>
            <View style={{ alignItems: 'center', gap: 4 }}>
              {name ? <Txt s="title" align="center">{name}</Txt> : null}
              {employeeCode ? <Reveal><Txt s="monoM" c="ink2" align="center" ltr>{employeeCode}</Txt></Reveal> : null}
            </View>
          </Card>
          <Banner title={t('Keep it to yourself')} body={t('Anyone with a photo of this code can be taken for you.')} />
        </>
      )}
    </Screen>
  );
}
