import { Stack } from 'expo-router';
import * as SplashScreenNative from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useState } from 'react';
import { RootContainer } from '@/components/Root';

import { colors } from '@/constants/theme';
import { AppProvider, useApp } from '@/context/AppContext';
import { SplashScreen } from '@/screens/SplashScreen';

SplashScreenNative.preventAutoHideAsync().catch(() => {});

function Shell() {
  const { ready } = useApp();
  const [minTimeDone, setMinTimeDone] = useState(false);

  useEffect(() => {
    SplashScreenNative.hideAsync().catch(() => {});
    const t = setTimeout(() => setMinTimeDone(true), 1800);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.white,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: colors.bg },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="validate" options={{ title: 'Validate Photos', presentation: 'card' }} />
      </Stack>
      {!(ready && minTimeDone) && <SplashScreen />}
    </>
  );
}

export default function RootLayout() {
  return (
    <RootContainer>
      <AppProvider>
        <Shell />
      </AppProvider>
    </RootContainer>
  );
}
