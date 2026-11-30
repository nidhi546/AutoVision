import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Logo, StatCard } from '@/components/ui';
import { APP_NAME } from '@/constants/config';
import { colors, radius, spacing } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { usePhotoPicker } from '@/hooks/usePhotoPicker';

export function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { stats, gallery, items } = useApp();
  const { pickFromLibrary, takePhoto } = usePhotoPicker();
  const busy = items.filter((i) => i.state === 'processing').length;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: spacing.lg, paddingTop: insets.top + spacing.lg, paddingBottom: spacing.xxl }}
    >
      <View style={styles.header}>
        <Logo size={44} />
        <View>
          <Text style={styles.hello}>Welcome to</Text>
          <Text style={styles.brand}>{APP_NAME}</Text>
        </View>
      </View>

      <Animated.View entering={FadeInDown.duration(400)}>
        <LinearGradient colors={['#1D4ED8', '#2563EB', '#3B82F6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <Ionicons name="scan" size={120} color="rgba(255,255,255,0.1)" style={styles.heroBg} />
          <Text style={styles.heroTitle}>Verify car photos{'\n'}with AI</Text>
          <Text style={styles.heroText}>Only photos that really contain a car get accepted. Analysis runs privately on your phone.</Text>
          <View style={{ gap: spacing.md, marginTop: spacing.lg }}>
            <Pressable onPress={pickFromLibrary} accessibilityRole="button" accessibilityLabel="Upload Photo" style={styles.heroBtn}>
              <Ionicons name="images" size={20} color={colors.accent} />
              <Text style={styles.heroBtnText}>Upload Photo</Text>
            </Pressable>
            <Pressable onPress={takePhoto} accessibilityRole="button" accessibilityLabel="Take Photo" style={[styles.heroBtn, styles.heroBtnAlt]}>
              <Ionicons name="camera" size={20} color={colors.white} />
              <Text style={[styles.heroBtnText, { color: colors.white }]}>Take Photo</Text>
            </Pressable>
          </View>
        </LinearGradient>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(120).duration(400)} style={styles.stats}>
        <StatCard icon="checkmark-circle" label="Accepted" value={stats.accepted} tint={colors.success} bg={colors.successSoft} />
        <StatCard icon="close-circle" label="Rejected" value={stats.rejected} tint={colors.danger} bg={colors.dangerSoft} />
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(220).duration(400)} style={{ gap: spacing.md }}>
        {items.length > 0 && (
          <Card style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{busy ? `Analyzing ${busy} photo${busy > 1 ? 's' : ''}…` : 'Current session'}</Text>
              <Text style={styles.muted}>{items.length} photo{items.length > 1 ? 's' : ''} in this session</Text>
            </View>
            <Button title="View" small onPress={() => router.push('/validate')} variant="secondary" />
          </Card>
        )}
        <Card style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Saved gallery</Text>
            <Text style={styles.muted}>{gallery.length} verified car photo{gallery.length === 1 ? '' : 's'}</Text>
          </View>
          <Button title="Open" small onPress={() => router.push('/gallery')} variant="secondary" />
        </Card>
      </Animated.View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.xl },
  hello: { color: colors.textMuted, fontSize: 13 },
  brand: { color: colors.white, fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  hero: { borderRadius: radius.xl, padding: spacing.xl, overflow: 'hidden' },
  heroBg: { position: 'absolute', right: -10, top: -10 },
  heroTitle: { color: colors.white, fontSize: 30, fontWeight: '800', letterSpacing: -0.8, lineHeight: 36 },
  heroText: { color: 'rgba(255,255,255,0.85)', fontSize: 15, lineHeight: 22, marginTop: spacing.sm },
  heroBtn: {
    backgroundColor: colors.white, minHeight: 52, borderRadius: radius.md, flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  heroBtnAlt: { backgroundColor: 'rgba(6,11,28,0.35)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  heroBtnText: { color: colors.accent, fontSize: 16, fontWeight: '700' },
  stats: { flexDirection: 'row', gap: spacing.md, marginVertical: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  rowTitle: { color: colors.white, fontSize: 16, fontWeight: '700' },
  muted: { color: colors.textMuted, fontSize: 14, marginTop: 2 },
});
