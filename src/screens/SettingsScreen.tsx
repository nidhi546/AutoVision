import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import React from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, ProgressBar, ScreenTitle } from '@/components/ui';
import { APP_NAME, DEFAULT_SETTINGS, THRESHOLD_MAX, THRESHOLD_MIN } from '@/constants/config';
import { colors, spacing } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { getProvider } from '@/services/carDetection';

export function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, resetStats } = useApp();
  const provider = getProvider();
  const pctValue = Math.round(settings.threshold * 100);
  const step = (d: number) =>
    updateSettings({ threshold: Math.min(THRESHOLD_MAX, Math.max(THRESHOLD_MIN, Math.round((settings.threshold + d) * 100) / 100)) });

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.bg }}
      contentContainerStyle={{ padding: spacing.lg, paddingTop: insets.top + spacing.lg, paddingBottom: 48, gap: spacing.lg }}
    >
      <ScreenTitle title="Settings" subtitle="Tune how strict car detection is" />

      <Card style={{ gap: spacing.md }}>
        <Text style={styles.h}>Confidence threshold</Text>
        <Text style={styles.muted}>A photo is accepted only if the AI is at least this sure it contains a car. Higher = stricter.</Text>
        <View style={styles.stepper}>
          <Button title="−5" small variant="secondary" onPress={() => step(-0.05)} disabled={settings.threshold <= THRESHOLD_MIN} />
          <Text style={styles.big}>{pctValue}%</Text>
          <Button title="+5" small variant="secondary" onPress={() => step(0.05)} disabled={settings.threshold >= THRESHOLD_MAX} />
        </View>
        <ProgressBar progress={(settings.threshold - THRESHOLD_MIN) / (THRESHOLD_MAX - THRESHOLD_MIN)} />
        <Button
          title={`Reset to default (${DEFAULT_SETTINGS.threshold * 100}%)`}
          variant="ghost"
          small
          onPress={() => updateSettings({ threshold: DEFAULT_SETTINGS.threshold })}
        />
      </Card>

      <Card style={styles.switchRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.h}>Also accept trucks</Text>
          <Text style={styles.muted}>Off by default — truck-only photos are rejected.</Text>
        </View>
        <Switch
          value={settings.acceptTrucks}
          onValueChange={(v) => updateSettings({ acceptTrucks: v })}
          trackColor={{ true: colors.accent, false: colors.border }}
          thumbColor={colors.white}
        />
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <View style={styles.titleRow}>
          <Ionicons name="shield-checkmark" size={20} color={colors.success} />
          <Text style={styles.h}>Privacy</Text>
        </View>
        <Text style={styles.muted}>
          • Detection runs entirely on your device using a bundled YOLOv8 model.{'\n'}
          • Your photos are never uploaded to any server.{'\n'}
          • Only accepted photos you choose to save are kept, in this app&apos;s private storage.{'\n'}
          • Rejected photos are never stored.{'\n'}
          • Deleting the app removes all saved data.
        </Text>
      </Card>

      <Card style={{ gap: spacing.sm }}>
        <View style={styles.titleRow}>
          <Ionicons name="information-circle" size={20} color={colors.accentBright} />
          <Text style={styles.h}>About {APP_NAME}</Text>
        </View>
        <Text style={styles.muted}>
          Version {Constants.expoConfig?.version ?? '1.0.0'}{'\n'}
          Model: {provider.name}{'\n'}
          Detects the COCO “car” class{settings.acceptTrucks ? ' and “truck”' : ''}.
        </Text>
        <Button
          title="Reset counters"
          variant="danger"
          small
          onPress={() =>
            Alert.alert('Reset counters?', 'Accepted and rejected totals go back to zero. Saved photos are kept.', [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Reset', style: 'destructive', onPress: resetStats },
            ])
          }
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  h: { color: colors.white, fontSize: 17, fontWeight: '700' },
  muted: { color: colors.textMuted, fontSize: 14, lineHeight: 21 },
  big: { color: colors.white, fontSize: 40, fontWeight: '800', letterSpacing: -1 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});
