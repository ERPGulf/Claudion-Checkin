import React from 'react';
import { Text } from 'react-native';
import ionicons from '@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json';
import material from '@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/MaterialCommunityIcons.json';
const set = (fontFamily, glyphs) => ({ name, size = 24, color, style }) => {
  if (!glyphs[name]) document.title = `BAD ICON ${name}`;
  return <Text style={[{ fontFamily, fontSize: size, lineHeight: size, color: glyphs[name] ? color : 'red' }, style]}>{glyphs[name] ? String.fromCodePoint(glyphs[name]) : `?${name}`}</Text>;
};
export const Ionicons = set('Ionicons', ionicons);
export const MaterialCommunityIcons = set('MaterialCommunityIcons', material);
Ionicons.glyphMap = ionicons; Ionicons.font = {};
export default Ionicons;
