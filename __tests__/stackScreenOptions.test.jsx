import React from 'react';
import { Platform, Text } from 'react-native';
import { act, render, renderHook } from '@testing-library/react-native';
import { SafeAreaProviderCompat } from '@react-navigation/elements';
import { NavigationContainer } from '@react-navigation/native';
import { setLanguage } from '../localization';
import useStackScreenOptions from '../navigation/useStackScreenOptions';

let mockDark = false;
jest.mock('../hooks/useAppTheme', () => () => ({ isDark: mockDark, colors: {} }));
jest.mock('expo-localization', () => ({ getLocales: () => [{ languageTag: 'en-US' }] }));

const originalOS = Platform.OS;
const optionsFor = async (os, language) => {
  Platform.OS = os;
  await act(async () => { await setLanguage(language); });
  const { result } = renderHook(() => useStackScreenOptions());
  return result.current({ route: { name: 'Attendance history' } });
};
afterEach(async () => {
  Platform.OS = originalOS;
  mockDark = false;
  await act(async () => { await setLanguage('en'); });
});

it('replaces the native header only on Android in Arabic', async () => {
  expect((await optionsFor('android', 'en')).header).toBeUndefined();
  expect((await optionsFor('ios', 'ar')).header).toBeUndefined();
  expect((await optionsFor('android', 'ar')).header).toEqual(expect.any(Function));
});

it("shows the screen's title and its own back button in that header", async () => {
  const { header } = await optionsFor('android', 'ar');
  const Screen = () => header({
    options: { headerTitle: 'سجل الحضور', headerTitleAlign: 'center', headerLeft: () => <Text>back</Text> },
    route: { name: 'Attendance history' },
    back: { title: undefined, href: undefined },
  });
  const ui = render(
    <SafeAreaProviderCompat>
      <NavigationContainer><Screen /></NavigationContainer>
    </SafeAreaProviderCompat>,
  );
  expect(ui.getByText('سجل الحضور')).toBeTruthy();
  expect(ui.getByText('back')).toBeTruthy();
});

it('gives every Android screen a status bar colour, so none inherits white icons', async () => {
  expect((await optionsFor('android', 'en')).statusBarStyle).toBe('dark');
  mockDark = true;
  expect((await optionsFor('android', 'en')).statusBarStyle).toBe('light');
});

it('never sets statusBarStyle on iOS, where it throws', async () => {
  expect('statusBarStyle' in (await optionsFor('ios', 'en'))).toBe(false);
});
