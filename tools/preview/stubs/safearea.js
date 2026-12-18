import React from 'react';
import { View } from 'react-native';
const insets = { top: 54, bottom: 34, left: 0, right: 0 };
export const useSafeAreaInsets = () => insets;
export const useSafeAreaFrame = () => ({ x: 0, y: 0, width: 393, height: 852 });
export const SafeAreaProvider = ({ children }) => children;
export const SafeAreaView = ({ children, style, edges = ['top', 'bottom'] }) => <View style={[{ paddingTop: edges.includes('top') ? 54 : 0, paddingBottom: edges.includes('bottom') ? 34 : 0 }, style]}>{children}</View>;
export const initialWindowMetrics = { insets, frame: { x: 0, y: 0, width: 393, height: 852 } };
