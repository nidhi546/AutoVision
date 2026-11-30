import React from 'react';
import { View } from 'react-native';
import { colors } from '@/constants/theme';

/** Full-screen background container used at the app root. */
export function RootContainer({ children }: { children: React.ReactNode }) {
  return <View style={{ flex: 1, backgroundColor: colors.bg }}>{children}</View>;
}
