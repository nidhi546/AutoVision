import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { colors, font, radius, spacing } from '@/constants/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function Logo({ size = 72 }: { size?: number }) {
  return (
    <LinearGradient
      colors={['#60A5FA', '#2563EB', '#1D4ED8']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ width: size, height: size, borderRadius: size * 0.3, alignItems: 'center', justifyContent: 'center' }}
    >
      <Ionicons name="car-sport" size={size * 0.56} color={colors.white} />
    </LinearGradient>
  );
}

interface ButtonProps {
  title: string;
  onPress: () => void;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  loading?: boolean;
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({ title, onPress, icon, variant = 'primary', loading, disabled, small, style }: ButtonProps) {
  const scale = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const bg = {
    primary: colors.accent,
    secondary: colors.cardAlt,
    danger: colors.dangerSoft,
    ghost: 'transparent',
  }[variant];
  const fg = variant === 'danger' ? colors.danger : colors.white;
  const off = disabled || loading;

  return (
    <Animated.View style={[anim, style, off && { opacity: 0.5 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        disabled={off}
        onPressIn={() => scale.set(withSpring(0.96, { damping: 15 }))}
        onPressOut={() => scale.set(withSpring(1, { damping: 15 }))}
        onPress={() => {
          Haptics.selectionAsync().catch(() => {});
          onPress();
        }}
        style={[
          styles.btn,
          small && styles.btnSmall,
          { backgroundColor: bg },
          variant === 'secondary' && { borderWidth: 1, borderColor: colors.border },
          variant === 'primary' && styles.btnShadow,
        ]}
      >
        {loading ? (
          <ActivityIndicator color={fg} />
        ) : (
          <>
            {icon && <Ionicons name={icon} size={small ? 16 : 20} color={fg} />}
            <Text style={[styles.btnText, small && { fontSize: 14 }, { color: fg }]}>{title}</Text>
          </>
        )}
      </Pressable>
    </Animated.View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function StatCard({ icon, label, value, tint, bg }: { icon: IconName; label: string; value: number; tint: string; bg: string }) {
  return (
    <View style={[styles.card, { flex: 1, gap: spacing.sm }]}>
      <View style={[styles.statIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={20} color={tint} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

export function ProgressBar({ progress, color = colors.accent }: { progress: number; color?: string }) {
  const w = useSharedValue(0);
  useEffect(() => {
    w.value = withTiming(Math.max(0, Math.min(1, progress)), { duration: 250 });
  }, [progress, w]);
  const style = useAnimatedStyle(() => ({ width: `${w.value * 100}%` }));
  return (
    <View style={styles.track}>
      <Animated.View style={[styles.fill, { backgroundColor: color }, style]} />
    </View>
  );
}

export function ScreenTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={{ gap: 4, marginBottom: spacing.lg }}>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.muted}>{subtitle}</Text> : null}
    </View>
  );
}

export function EmptyState({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <View style={{ alignItems: 'center', padding: spacing.xxl, gap: spacing.md }}>
      <View style={[styles.statIcon, { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.accentSoft }]}>
        <Ionicons name={icon} size={32} color={colors.accentBright} />
      </View>
      <Text style={font.h2 as any}>{title}</Text>
      <Text style={[styles.muted, { textAlign: 'center' }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  btn: {
    minHeight: 52,
    borderRadius: radius.md,
    paddingHorizontal: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  btnSmall: { minHeight: 40, paddingHorizontal: spacing.lg, borderRadius: radius.sm },
  btnShadow: {
    shadowColor: colors.accent,
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  btnText: { fontSize: 16, fontWeight: '700' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  statValue: { color: colors.white, fontSize: 32, fontWeight: '800', letterSpacing: -1 },
  muted: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  title: { color: colors.white, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 3 },
});
