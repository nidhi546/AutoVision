import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, ZoomIn } from 'react-native-reanimated';

import { Logo } from '@/components/ui';
import { APP_NAME, APP_TAGLINE } from '@/constants/config';
import { colors } from '@/constants/theme';

export function SplashScreen() {
  return (
    <LinearGradient colors={[colors.bgDeep, colors.bg, '#12235A']} style={styles.root}>
      <Animated.View entering={ZoomIn.duration(600).springify().damping(13)}>
        <Logo size={112} />
      </Animated.View>
      <Animated.Text entering={FadeInDown.delay(300).duration(500)} style={styles.name}>
        {APP_NAME}
      </Animated.Text>
      <Animated.Text entering={FadeInDown.delay(500).duration(500)} style={styles.tag}>
        {APP_TAGLINE}
      </Animated.Text>
      <Animated.View entering={FadeIn.delay(900)} style={styles.footer}>
        <View style={styles.dot} />
        <Text style={styles.foot}>Private · On-device AI</Text>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 12, zIndex: 100 },
  name: { color: colors.white, fontSize: 40, fontWeight: '800', letterSpacing: -1, marginTop: 12 },
  tag: { color: colors.accentBright, fontSize: 16, fontWeight: '500', letterSpacing: 0.5 },
  footer: { position: 'absolute', bottom: 56, flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success },
  foot: { color: colors.textMuted, fontSize: 13 },
});
