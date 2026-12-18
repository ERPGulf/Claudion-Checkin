/* eslint-disable react/prop-types */
import React, { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation, useRoute } from '@react-navigation/native';
import Toast from 'react-native-toast-message';
import useAttendanceRequest from '../../../hooks/useAttendanceRequest';
import { SAMPLE_DATA } from '../../flags';
import { formatDay, formatRange } from '../../format';
import { useT } from '../../strings';
import { useTheme } from '../../theme';
import { Button, OptionSheet, Sheet } from '../../ui';
import { FormView, findErrors } from './FormView';
import { TYPES } from './requests';

const iOS = Platform.OS === 'ios';

/** iOS shows a wheel that stays until Done; Android opens its own dialog. 24-hour in both. */
function Picker({ open, title, mode, value, onChange, onClose, max, min }) {
  const { t, language } = useT();
  const { isDark } = useTheme();
  if (!open && !iOS) return null;
  const picker = (
    <DateTimePicker
      mode={mode}
      value={value}
      onChange={onChange}
      maximumDate={max}
      minimumDate={min}
      is24Hour
      locale={language === 'ar' ? 'ar' : 'en-GB'}
      display={iOS ? 'spinner' : 'default'}
      themeVariant={iOS ? (isDark ? 'dark' : 'light') : undefined}
    />
  );
  if (!iOS) return picker;
  return <Sheet visible={open} onClose={onClose} title={title} footer={<Button kind="dark" label={t('Done')} onPress={onClose} />}>{picker}</Sheet>;
}

/** The document picker gives no size; the file kind stands in for it. */
const fileMeta = (file, t) => (file.size ? t('{{size}} KB', { size: Math.max(1, Math.round(file.size / 1024)) }) : file.name?.split('.').pop()?.toUpperCase());

/**
 * Route `Attendance request`. Params, all optional: `type` (a value of TYPES) and
 * `prefill` from the saved-punch screens, which hooks/useAttendanceRequest reads.
 */
export default function RequestForm() {
  const { t, language } = useT();
  const navigation = useNavigation();
  const asked = useRoute().params?.type;
  const preset = TYPES.find(({ value }) => value === asked);
  const [note, setNote] = useState('');
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState(false);

  const form = useAttendanceRequest({
    onSent: ({ attachmentFailed }) => {
      const days = form.fromDate.toDateString() === form.toDate.toDateString() ? formatDay(form.fromDate, language, { weekday: true }) : formatRange(form.fromDate, form.toDate, language);
      Toast.show({
        type: attachmentFailed ? 'warn' : 'success',
        text1: t('Request sent'),
        text2: attachmentFailed ? t('The file wasn’t added. Send it to your manager another way.') : `${t(type.title)} · ${days}`,
      });
      if (navigation.isFocused()) navigation.goBack();
    },
    onFailed: () => setFailed(true),
  });
  const { setSelectedReason } = form;
  useEffect(() => { if (preset) setSelectedReason(preset.value); }, [preset, setSelectedReason]);
  const type = preset || TYPES.find(({ value }) => value === form.selectedReason);
  const needsReason = SAMPLE_DATA; // docs/claudion-2/api/requests.md, 1
  const errors = findErrors(t, language, {
    type, needsReason, reason: note, from: form.fromDate, start: form.fromTime, rangeInvalid: form.dateRangeInvalid, timesInvalid: form.timeRangeInvalid,
  });

  const send = () => {
    setTried(true);
    setFailed(false);
    if (!Object.values(errors).some(Boolean)) form.handleSubmit();
  };

  return (
    <FormView
      type={type}
      chooseType={!preset}
      onType={(next) => setSelectedReason(next.value)}
      from={form.fromDate} to={form.toDate} start={form.fromTime} end={form.toTime}
      onFrom={form.openFromPicker} onTo={form.openToPicker} onStart={form.openFromTimePicker} onEnd={form.openToTimePicker}
      needsReason={needsReason} reason={note} onReason={setNote}
      file={form.attachment ? { name: form.attachment.name, meta: fileMeta(form.attachment, t) } : null}
      onAttach={form.pickAttachment} onRemoveFile={form.removeAttachment}
      errors={tried ? errors : undefined}
      failed={failed}
      sending={form.loading}
      onSend={send}
      onBack={navigation.goBack}
    >
      <Picker open={form.showFromPicker} title={t('From')} mode="date" value={form.fromDate} max={form.today} onChange={form.onFromDateChange} onClose={form.closeFromPicker} />
      <Picker open={form.showToPicker} title={t('To')} mode="date" value={form.toDate} max={form.today} min={form.fromDate} onChange={form.onToDateChange} onClose={form.closeToPicker} />
      <Picker open={form.showFromTimePicker} title={t('Start')} mode="time" value={form.fromTime} onChange={form.onFromTimeChange} onClose={form.closeFromTimePicker} />
      <Picker open={form.showToTimePicker} title={t('End')} mode="time" value={form.toTime} onChange={form.onToTimeChange} onClose={form.closeToTimePicker} />
      <OptionSheet
        visible={form.isBottomSheetVisible}
        onClose={form.closeBottomSheet}
        title={t('Add a photo or file')}
        options={[
          { value: 'camera', label: t('Take a photo'), icon: 'camera-outline' },
          { value: 'gallery', label: t('Choose a photo'), icon: 'image-outline' },
          { value: 'file', label: t('Choose a file'), icon: 'document-outline' },
        ]}
        onSelect={(source) => ({ camera: form.handlePickCamera, gallery: form.handlePickGallery, file: form.handlePickDocument })[source]()}
      />
    </FormView>
  );
}
