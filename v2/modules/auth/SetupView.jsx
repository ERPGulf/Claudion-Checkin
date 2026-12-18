/* eslint-disable react/prop-types */
import React from 'react';
import { isolateBidi } from '../../../localization';
import { useT } from '../../strings';
import { Screen } from '../../ui';
import { AuthTop, Checklist, Heading } from './parts';

/** S8. `items` lists only what really finished; see Checklist. */
export default function SetupView({ name, company, items }) {
  const { t } = useT();
  const body = company ? t('Signed in as {{name}} at {{company}}. This takes a few seconds.', { name: isolateBidi(name), company: isolateBidi(company.replace(/\.$/, '')) }) : name ? t('Signed in as {{name}}. This takes a few seconds.', { name: isolateBidi(name) }) : t('This takes a few seconds.');
  return (
    <Screen header={<AuthTop logo />} contentStyle={{ paddingTop: 68 }}>
      <Heading title={t('Setting up your workspace')} body={body} />
      <Checklist items={items} />
    </Screen>
  );
}
