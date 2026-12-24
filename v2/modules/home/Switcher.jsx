/* eslint-disable react/prop-types */
import React, { useRef } from 'react';
import { ScrollView, View } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import PressableScale from '../../../components/common/PressableScale';
import { navigationRef } from '../../../navigation/rootNavigation';
import { selectEmployeeCode } from '../../../redux/Slices/UserSlice';
import { useSample } from '../../navigation/modules';
import { useT } from '../../strings';
import { RADIUS, SPACE, useTheme } from '../../theme';
import { Glyph, Icon, Sheet, Txt } from '../../ui';
import sampleCards from './sample';
import { attendanceCard, openRequests, useAttendanceState } from './summary';

/** `current` is a module key or `home`; `meta[key]` is the second line. */
export function SwitcherView({ visible, onClose, modules, onPick, current, meta }) {
  const { c } = useTheme();
  const { t } = useT();
  const rows = [{ key: 'home', name: 'Home', icon: 'home-outline' }, ...modules];
  return (
    <Sheet visible={visible} onClose={onClose} title={t('Switch module')}>
      <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: SPACE.gutter, gap: SPACE.xs }}>
        {rows.map(({ key, name, icon }) => {
          const on = key === current;
          return (
            <PressableScale
              key={key}
              onPress={() => onPick(key)}
              scaleTo={0.99}
              accessibilityLabel={[t(name), meta[key]].filter(Boolean).join(', ')}
              accessibilityState={{ selected: on }}
              style={{ minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingVertical: SPACE.sm, paddingHorizontal: on ? SPACE.md : 0, borderRadius: RADIUS.control, backgroundColor: on ? c.accentSurface : 'transparent' }}
            >
              <Glyph icon={icon} tone="brand" size={22} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt s={on ? 'headline' : 'bodyM'}>{t(name)}</Txt>
                {meta[key] ? <Txt s="bodyS" c={key === 'twofactor' ? 'warn' : 'ink3'}>{meta[key]}</Txt> : null}
              </View>
              {on ? <Icon name="checkmark" size={20} c="accent" /> : null}
            </PressableScale>
          );
        })}
      </ScrollView>
    </Sheet>
  );
}

/** Module switcher (design H5). `onPick(key)`; `home` is the Home row. */
export default function Switcher({ visible, onClose, modules, onPick }) {
  const { t, language } = useT();
  const attendance = useAttendanceState(visible);
  const employee = useSelector(selectEmployeeCode);
  // Only what Home already loaded; opening the switcher sends no request.
  const leaves = useQueryClient().getQueryData(['leaveApplications', employee]);
  const leave = leaves ? openRequests({ leaves }, t, language)[0]?.leave : null;
  const sample = useSample() ? sampleCards(t) : {};
  const root = navigationRef.isReady() ? navigationRef.getRootState() : null;
  const route = root?.routes[root.index]?.name;
  // A pick navigates at once while the sheet is still sliding away; the tick stays on
  // the row it was on, so the rows do not shift under the closing sheet.
  const current = useRef();
  if (visible) current.current = route === 'homeTab' ? 'home' : modules.find((module) => module.route === route)?.key;
  return (
    <SwitcherView
      visible={visible}
      onClose={onClose}
      modules={modules}
      onPick={onPick}
      current={current.current}
      meta={{
        home: t('Today across your modules'),
        attendance: attendanceCard({ ...attendance, now: Date.now() + attendance.offset }, t, language).short,
        assistant: sample.assistant?.short,
        implementor: sample.implementor?.short,
        stock: sample.stock?.short,
        hr: leave ? t('Leave {{range}} pending', { range: leave }) : null,
        twofactor: sample.twofactor?.short,
      }}
    />
  );
}
