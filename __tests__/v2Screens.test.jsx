/**
 * Every 2.0 screen in its gallery state, in both languages. Catches crashes,
 * text left in English on Arabic screens, and icon names that do not exist.
 * One module: npx jest v2Screens -t "hr "
 */
import React from 'react';
import fs from 'node:fs';
import path from 'node:path';
import { act, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { setLanguage } from '../localization';
import { setMode } from '../settings/appearance';
import { missingArabic, translate, arabicPlural } from '../v2/strings';
import { formatMinutes, formatRange, formatDay, formatClock } from '../v2/format';
import { availableModules } from '../v2/navigation/modules';

jest.mock('../v2/flags', () => ({ V2_UI: true, SAMPLE_DATA: true }));
const mockBadIcons = new Set();
jest.mock('@expo/vector-icons', () => {
  const Ionicons = require('@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json');
  const MaterialCommunityIcons = require('@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json');
  const only = (glyphs) => ({ name }) => { if (!(name in glyphs)) mockBadIcons.add(String(name)); return null; };
  return { Ionicons: only(Ionicons), MaterialCommunityIcons: only(MaterialCommunityIcons) };
});
jest.mock('@react-navigation/native', () => {
  const nav = { navigate: jest.fn(), goBack: jest.fn(), push: jest.fn(), replace: jest.fn(), popTo: jest.fn(), setOptions: jest.fn(), canGoBack: () => true, addListener: () => () => {}, getParent: () => null, isFocused: () => true, dispatch: jest.fn() };
  return { ...jest.requireActual('@react-navigation/native'), useNavigation: () => nav, useRoute: () => ({ name: 'test', params: {} }), useIsFocused: () => true, useFocusEffect: () => {} };
});

const METRICS = { insets: { top: 54, bottom: 34, left: 0, right: 0 }, frame: { x: 0, y: 0, width: 393, height: 852 } };
const MODULES = fs.readdirSync(path.join(__dirname, '../v2/modules'));

describe.each(MODULES)('%s screens', (module) => {
  let gallery;
  try {
    gallery = require(`../v2/modules/${module}/gallery`).default;
  } catch (error) {
    // One broken module must not hide the results of the others.
    test('gallery loads', () => { throw error; });
    return;
  }
  const entries = Object.entries(gallery);

  if (!entries.length) {
    test.todo('gallery');
    return;
  }

  test.each(entries)('%s', async (code, entry) => {
    const element = <SafeAreaProvider initialMetrics={METRICS}>{typeof entry === 'function' ? React.createElement(entry) : entry}</SafeAreaProvider>;
    await act(async () => { await setLanguage('en'); await setMode('light'); });
    const english = render(element);
    expect(english.toJSON()).toBeTruthy();
    english.unmount();

    missingArabic.clear();
    mockBadIcons.clear();
    await act(async () => { await setLanguage('ar'); await setMode('dark'); });
    const arabic = render(element);
    expect(arabic.toJSON()).toBeTruthy();
    arabic.unmount();
    expect([...missingArabic]).toEqual([]);
    expect([...mockBadIcons]).toEqual([]);
  });
});

test('Arabic plurals, dates and durations', () => {
  expect([0, 1, 2, 3, 10, 11, 99, 100, 103].map(arabicPlural)).toEqual(['zero', 'one', 'two', 'few', 'few', 'many', 'many', 'other', 'few']);
  expect(formatRange('2026-12-21', '2026-12-24')).toBe('21–24 Dec');
  expect(formatRange('2026-12-30', '2027-01-02')).toBe('30 Dec – 2 Jan');
  expect(formatDay('2026-12-15', 'en', { weekday: true })).toBe('Tue 15 Dec');
  expect(formatDay('2026-12-15', 'ar', { weekday: true })).toBe('الثلاثاء 15 ديسمبر');
  expect(formatClock('2026-12-15 07:58:12')).toBe('07:58');
  expect(formatDay('nonsense')).toBe('');
  const t = (key, options) => translate(key, options, 'en');
  expect([388, 60, 5].map((value) => formatMinutes(value, t))).toEqual(['6 h 28 m', '1 h', '5 m']);
});

test('modules without a backend exist only in sample-data builds', () => {
  expect(availableModules(null, false).map(({ key }) => key)).toEqual(['attendance', 'hr']);
  expect(availableModules(null, true)).toHaveLength(6);
});
