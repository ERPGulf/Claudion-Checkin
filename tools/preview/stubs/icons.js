import React from 'react';
import { Text } from 'react-native';
import glyphs from '@expo/vector-icons/build/vendor/react-native-vector-icons/glyphmaps/Ionicons.json';
export const Ionicons = ({ name, size = 24, color, style }) => {
  if (!glyphs[name]) document.title = `BAD ICON ${name}`;
  return <Text style={[{ fontFamily: 'Ionicons', fontSize: size, lineHeight: size, color: glyphs[name] ? color : 'red' }, style]}>{glyphs[name] ? String.fromCodePoint(glyphs[name]) : `?${name}`}</Text>;
};
Ionicons.glyphMap = glyphs; Ionicons.font = {};
export default Ionicons;
