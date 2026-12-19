/* eslint-disable react/prop-types */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, TextInput, View } from 'react-native';
import PressableScale from '../../components/common/PressableScale';
import { RADIUS, SIZE, SPACE, shadow, textStyle, useTheme } from '../theme';
import { useT } from '../strings';
import Icon, { Tile } from './Icon';
import { IconButton } from './buttons';
import { Appear, EASE_IN_OUT, EASE_OUT, tick } from './motion';
import Txt from './Txt';

/** Label above, hint or error below. Wrap any control. */
export function Field({ label, hint, error, children, style }) {
  return (
    <View style={[{ gap: SPACE.sm }, style]}>
      {label ? <Txt s="label" c="ink2">{label}</Txt> : null}
      {children}
      {error ? (
        <Appear when={error} rise={-4}><Txt s="bodyS" c="alert" accessibilityRole="alert">{error}</Txt></Appear>
      ) : hint ? <Txt s="bodyS" c="ink3">{hint}</Txt> : null}
    </View>
  );
}

const box = (c, { focused, error, disabled }) => ({
  minHeight: SIZE.field, borderRadius: RADIUS.control, borderWidth: focused || error ? 1.5 : 1, paddingHorizontal: 14,
  borderColor: error ? c.alert : focused ? c.accent : c.lineStrong, backgroundColor: disabled ? c.sunken : c.surface,
});

/**
 * Text input. `secure` adds the show/hide button; `ltr` for codes, addresses and
 * emails. No shadow on focus: it makes the field lose the keyboard.
 */
export function TextField({ label, hint, error, secure, ltr, end, multiline, disabled, style, inputRef, onFocus, onBlur, ...input }) {
  const { c } = useTheme();
  const { t, isRTL } = useT();
  const [focused, setFocused] = useState(false);
  const [shown, setShown] = useState(false);
  return (
    <Field label={label} hint={hint} error={error} style={style}>
      <View style={[box(c, { focused, error, disabled }), { flexDirection: 'row', alignItems: multiline ? 'flex-start' : 'center', gap: SPACE.sm }]}>
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          placeholderTextColor={c.ink3}
          selectionColor={c.accent}
          editable={!disabled}
          multiline={multiline}
          secureTextEntry={!!secure && !shown}
          maxFontSizeMultiplier={2}
          {...input}
          onFocus={(event) => { setFocused(true); onFocus?.(event); }}
          onBlur={(event) => { setFocused(false); onBlur?.(event); }}
          style={[textStyle('bodyM', isRTL && !ltr), { flex: 1, color: c.ink, lineHeight: undefined, minHeight: multiline ? 96 : 50, paddingVertical: multiline ? 14 : 0, textAlignVertical: multiline ? 'top' : 'center', textAlign: ltr ? 'left' : isRTL ? 'right' : 'left', writingDirection: ltr || !isRTL ? 'ltr' : 'rtl' }]}
        />
        {secure ? <IconButton kind="plain" icon={shown ? 'eye-off-outline' : 'eye-outline'} label={shown ? t('Hide password') : t('Show password')} onPress={() => setShown(!shown)} style={{ marginEnd: -10 }} /> : null}
        {end || (error && !secure ? <Icon name="alert-circle-outline" size={20} c="alert" /> : null)}
      </View>
    </Field>
  );
}

/** Looks like an input, opens a sheet or a date picker. */
export function SelectField({ label, hint, error, value, placeholder, icon = 'chevron-down', onPress, disabled, style }) {
  const { c } = useTheme();
  return (
    <Field label={label} hint={hint} error={error} style={style}>
      <PressableScale onPress={onPress} disabled={disabled} scaleTo={0.99} accessibilityLabel={[label, value || placeholder].filter(Boolean).join(', ')} style={[box(c, { error, disabled }), { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, paddingVertical: SPACE.sm }]}>
        <Txt s="bodyM" c={value ? 'ink' : 'ink3'} style={{ flex: 1 }}>{value || placeholder}</Txt>
        <Icon name={error ? 'alert-circle-outline' : icon} size={20} c={error ? 'alert' : 'ink2'} />
      </PressableScale>
    </Field>
  );
}

export function SearchField({ placeholder, value, onChangeText, ...input }) {
  const { c } = useTheme();
  const { t, isRTL } = useT();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: SIZE.touch, paddingHorizontal: 14, borderRadius: RADIUS.control, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface }}>
      <Icon name="search-outline" size={20} c="ink3" />
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={c.ink3}
        selectionColor={c.accent}
        value={value}
        onChangeText={onChangeText}
        returnKeyType="search"
        maxFontSizeMultiplier={2}
        {...input}
        style={[textStyle('body', isRTL), { flex: 1, minHeight: 42, paddingVertical: 0, lineHeight: undefined, color: c.ink, textAlign: isRTL ? 'right' : 'left' }]}
      />
      {value ? <IconButton kind="plain" size={32} icon="close-circle" label={t('Clear')} onPress={() => onChangeText('')} /> : null}
    </View>
  );
}

/** Filter or choice chip. `on` is selected; `dropdown` opens a sheet. */
export function Chip({ label, count, on, dropdown, onPress, icon }) {
  const { c } = useTheme();
  const active = on && !dropdown;
  const fg = active ? 'onDark' : on ? 'accent' : 'ink';
  return (
    <PressableScale onPress={onPress} accessibilityLabel={count == null ? label : `${label}, ${count}`} accessibilityState={{ selected: !!on }} hitSlop={2} style={{ minHeight: SIZE.touch, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: SPACE.md, borderRadius: RADIUS.tile, borderWidth: 1, borderColor: active ? c.brand : on ? c.accent : c.lineStrong, backgroundColor: active ? c.brand : on ? c.accentTint : c.surface }}>
      {active ? <Icon name="checkmark" size={14} c="onDark" /> : icon ? <Icon name={icon} size={16} c={fg} /> : null}
      <Txt s="label" c={fg}>{label}</Txt>
      {count != null ? <Txt s="caption" c={active ? 'onDark2' : 'ink3'}>{count}</Txt> : null}
      {dropdown ? <Icon name="chevron-down" size={16} c={on ? 'accent' : 'ink2'} /> : null}
    </PressableScale>
  );
}

export const Chips = ({ children, style }) => <View style={[{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm }, style]}>{children}</View>;

/** Two to four views of one list. `options`: [{ value, label, count }]. */
export function Segment({ options, value, onChange }) {
  const { c } = useTheme();
  const { isRTL } = useT();
  // One raised pill slides to the chosen option. Until the width is known the
  // chosen option draws its own pill, so the first frame is already right.
  const [width, setWidth] = useState(0);
  const index = options.findIndex((option) => option.value === value);
  const x = useRef(new Animated.Value(Math.max(index, 0))).current;
  useEffect(() => {
    if (index >= 0) Animated.timing(x, { toValue: index, duration: 220, easing: EASE_IN_OUT, useNativeDriver: true }).start();
  }, [index, x]);
  const step = width ? (width - 8) / options.length : 0;
  return (
    <View accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ flexDirection: 'row', padding: 4, borderRadius: RADIUS.control, backgroundColor: c.sunken }}>
      {step && index >= 0 ? <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 4, bottom: 4, start: 4, width: step, borderRadius: RADIUS.tileS, backgroundColor: c.surface, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, isRTL ? -step : step] }) }] }, shadow(c, 'raised')]} /> : null}
      {options.map((option) => {
        const on = option.value === value;
        const own = on && !step;
        return (
          <PressableScale key={option.value} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { if (!on) tick(); onChange(option.value); }} scaleTo={0.98} style={[{ flex: 1, minHeight: SIZE.touch, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: SPACE.sm, borderRadius: RADIUS.tileS, backgroundColor: own ? c.surface : 'transparent' }, own ? shadow(c, 'raised') : null]}>
            <Txt s="label" c={on ? 'ink' : 'ink2'} align="center" style={{ flexShrink: 1 }}>{option.label}</Txt>
            {option.count != null ? <View style={{ paddingHorizontal: 6, borderRadius: RADIUS.badge, backgroundColor: on ? c.accentTint : 'transparent' }}><Txt s="caption" c={on ? 'accent' : 'ink3'}>{option.count}</Txt></View> : null}
          </PressableScale>
        );
      })}
    </View>
  );
}

export function Toggle({ value, onChange, label, disabled }) {
  const { c } = useTheme();
  const { isRTL } = useT();
  // The knob slides and the colour fades, as a platform switch does.
  const on = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(on, { toValue: value ? 1 : 0, duration: 180, easing: EASE_OUT, useNativeDriver: true }).start();
  }, [value, on]);
  return (
    <View style={{ opacity: disabled ? 0.5 : 1 }}>
      <PressableScale accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: !!value, disabled: !!disabled }} disabled={disabled} onPress={() => { tick(); onChange(!value); }} hitSlop={10} style={{ width: 48, height: 28, padding: 3, borderRadius: RADIUS.tileS, backgroundColor: c.lineStrong }}>
        <Animated.View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, borderRadius: RADIUS.tileS, backgroundColor: c.accent, opacity: on }} />
        <Animated.View style={[{ width: 22, height: 22, borderRadius: 6, backgroundColor: c.surface, transform: [{ translateX: on.interpolate({ inputRange: [0, 1], outputRange: [0, isRTL ? -20 : 20] }) }] }, shadow(c, 'raised')]} />
      </PressableScale>
    </View>
  );
}

export function CheckRow({ label, hint, value, onChange }) {
  const { c } = useTheme();
  return (
    <PressableScale accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked: !!value }} onPress={() => { tick(); onChange(!value); }} scaleTo={0.99} style={{ flexDirection: 'row', gap: SPACE.md, paddingVertical: SPACE.sm, minHeight: SIZE.touch, alignItems: hint ? 'flex-start' : 'center' }}>
      <View style={{ width: 26, height: 26, borderRadius: RADIUS.tileS, alignItems: 'center', justifyContent: 'center', backgroundColor: value ? c.accent : c.surface, borderWidth: value ? 0 : 1.5, borderColor: c.lineStrong }}>
        <Appear when={value} initial={false} rise={0} scale={0.88}>{value ? <Icon name="checkmark" size={16} c="onAccent" /> : null}</Appear>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt s="bodyM">{label}</Txt>
        {hint ? <Txt s="bodyS" c="ink3">{hint}</Txt> : null}
      </View>
    </PressableScale>
  );
}

/** One-time code. One real input under the cells, so paste and autofill work. */
export function OtpField({ value, onChange, length = 6, error, label, autoFocus }) {
  const { c } = useTheme();
  const input = useRef(null);
  const [focused, setFocused] = useState(false);
  return (
    <Field error={error}>
      <View style={{ direction: 'ltr' }}>
        <View style={{ flexDirection: 'row', gap: SPACE.sm }} pointerEvents="none">
          {Array.from({ length }, (_, i) => {
            const here = focused && i === Math.min(value.length, length - 1);
            return (
              <View key={i} style={{ flex: 1, maxWidth: 56, height: 58, borderRadius: RADIUS.control, alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: here || error ? 1.5 : 1, borderColor: error ? c.alert : here ? c.accent : c.lineStrong }}>
                <Txt s="numM" align="center" ltr>{value[i] || ''}</Txt>
              </View>
            );
          })}
        </View>
        <TextInput
          ref={input}
          accessibilityLabel={label}
          value={value}
          onChangeText={(text) => onChange(text.replace(/[٠-٩]/g, (digit) => digit.charCodeAt(0) - 0x660).replace(/\D/g, '').slice(0, length))}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoFocus={autoFocus}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          caretHidden
          style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, opacity: 0.02 }}
        />
      </View>
    </Field>
  );
}

/** Steps of a short flow: [{ label }], `current` is the index. */
export function Stepper({ steps, current }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: SPACE.sm }}>
      {steps.map((label, i) => (
        <View key={label} style={{ flex: 1, gap: SPACE.sm }}>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: i < current ? c.ok : i === current ? c.accent : c.sunken }} />
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            {i < current ? <Icon name="checkmark" size={16} c="ok" /> : <Txt s="badge" c={i === current ? 'ink' : 'ink3'}>{i + 1}</Txt>}
            <Txt s="label" c={i === current ? 'ink' : i < current ? 'ink2' : 'ink3'} style={{ flexShrink: 1 }}>{label}</Txt>
          </View>
        </View>
      ))}
    </View>
  );
}

/** Counted quantity. Zero is allowed. */
export function Quantity({ value, unit, onChange, label }) {
  const { c } = useTheme();
  const { t, isRTL } = useT();
  const set = (next) => { tick(); onChange(String(Math.max(0, next))); };
  const number = Number(value) || 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, padding: SPACE.md, borderRadius: RADIUS.card, borderWidth: 1, borderColor: c.lineStrong, backgroundColor: c.surface }}>
      <IconButton size={SIZE.button} icon="remove" label={t('One less')} disabled={number <= 0} onPress={() => set(number - 1)} />
      <View style={{ flex: 1, alignItems: 'center' }}>
        <TextInput accessibilityLabel={label} value={String(value)} onChangeText={(text) => onChange(text.replace(/[^\d.]/g, ''))} keyboardType="decimal-pad" selectTextOnFocus maxFontSizeMultiplier={1.4} style={[textStyle('numL', isRTL), { width: '100%', color: c.ink, textAlign: 'center', padding: 0, lineHeight: undefined }]} />
        {unit ? <Txt s="caption" c="ink3" align="center">{unit}</Txt> : null}
      </View>
      <IconButton size={SIZE.button} icon="add" label={t('One more')} onPress={() => set(number + 1)} />
    </View>
  );
}

/** Attachment slot: empty, then the chosen file with a remove button. */
export function AttachField({ label, title, hint, file, onPress, onRemove, error }) {
  const { c } = useTheme();
  const { t } = useT();
  return (
    <Field label={label} error={error}>
      <PressableScale onPress={onPress} scaleTo={0.99} accessibilityLabel={file ? file.name : title || t('Add a photo or file')} style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.md, padding: SPACE.md, minHeight: 64, borderRadius: RADIUS.control, borderWidth: 1, borderStyle: file ? 'solid' : 'dashed', borderColor: error ? c.alert : c.lineStrong, backgroundColor: file ? c.surface : 'transparent' }}>
        <Tile icon={file ? 'document-text-outline' : 'attach-outline'} tone={file ? 'neutral' : 'brand'} size={40} iconSize={22} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt s="bodyM" numberOfLines={1}>{file ? file.name : title || t('Add a photo or file')}</Txt>
          <Txt s="bodyS" c="ink3">{file ? file.meta : hint || t('Optional · JPG, PNG or PDF')}</Txt>
        </View>
        {file && onRemove ? <IconButton kind="plain" icon="close" label={t('Remove file')} onPress={onRemove} /> : <Icon name="add" size={20} c="ink2" />}
      </PressableScale>
    </Field>
  );
}
