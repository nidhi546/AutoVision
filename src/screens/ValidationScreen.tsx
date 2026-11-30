import { router } from 'expo-router';
import React from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ValidationCard } from '@/components/ValidationCard';
import { Button, EmptyState } from '@/components/ui';
import { colors, spacing } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import { usePhotoPicker } from '@/hooks/usePhotoPicker';
import { getProvider } from '@/services/carDetection';

export function ValidationScreen() {
  const insets = useSafeAreaInsets();
  const { items, retry, removeItem, saveItem, saveAllAccepted, clearSession, settings } = useApp();
  const { pickFromLibrary, takePhoto } = usePhotoPicker();

  const accepted = items.filter((i) => i.state === 'accepted').length;
  const unsaved = items.filter((i) => i.state === 'accepted' && !i.saved).length;
  const busy = items.some((i) => i.state === 'processing');
  const provider = getProvider();

  const guard = (fn: () => Promise<unknown>) => () =>
    fn().catch(() => Alert.alert('Could not save', 'The photo could not be stored. Check free space and try again.'));

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 200 }}>
        <Text style={styles.note}>
          {provider.onDevice ? '🔒 Analyzed on your device — photos never leave your phone.' : '☁️ Photos are sent to the detection service.'}
          {'  '}Threshold {Math.round(settings.threshold * 100)}%
        </Text>

        {items.length === 0 ? (
          <EmptyState icon="images-outline" title="No photos yet" text="Pick or capture a car photo to validate it." />
        ) : (
          items.map((item) => (
            <ValidationCard
              key={item.id}
              item={item}
              onRetry={() => retry(item.id)}
              onRemove={() => removeItem(item.id)}
              onSave={guard(() => saveItem(item.id))}
              onPickAnother={() => {
                removeItem(item.id);
                pickFromLibrary();
              }}
            />
          ))
        )}
      </ScrollView>

      <View style={[styles.bar, { paddingBottom: insets.bottom + spacing.md }]}>
        <View style={{ flexDirection: 'row', gap: spacing.md }}>
          <Button title="Add Photos" icon="images" variant="secondary" small onPress={pickFromLibrary} style={{ flex: 1 }} />
          <Button title="Camera" icon="camera" variant="secondary" small onPress={takePhoto} style={{ flex: 1 }} />
        </View>
        {unsaved > 0 ? (
          <Button
            title={`Save ${unsaved} Accepted Photo${unsaved > 1 ? 's' : ''}`}
            icon="download"
            disabled={busy}
            onPress={guard(async () => {
              await saveAllAccepted();
              router.push('/gallery');
            })}
          />
        ) : items.length > 0 ? (
          <Button
            title={accepted ? 'Done' : 'Clear'}
            variant="ghost"
            onPress={() => {
              if (!busy) clearSession();
              router.back();
            }}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  note: { color: colors.textMuted, fontSize: 13, marginBottom: spacing.lg, lineHeight: 19 },
  bar: {
    position: 'absolute', left: 0, right: 0, bottom: 0, padding: spacing.lg, gap: spacing.sm,
    backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border,
  },
});
