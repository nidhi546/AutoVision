import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, ZoomIn } from 'react-native-reanimated';

import { colors, radius, spacing } from '@/constants/theme';
import { getDetectionConfidence } from '@/services/carDetection';
import type { ValidationItem } from '@/types';
import { Button, ProgressBar } from './ui';

interface Props {
  item: ValidationItem;
  onRetry: () => void;
  onRemove: () => void;
  onSave: () => void;
  onPickAnother: () => void;
}

export function ValidationCard({ item, onRetry, onRemove, onSave, onPickAnother }: Props) {
  const { state } = item;
  const tint =
    state === 'accepted' ? colors.success : state === 'processing' ? colors.accent : state === 'duplicate' ? colors.warning : colors.danger;

  return (
    <Animated.View entering={FadeIn.duration(250)} style={[styles.card, { borderColor: state === 'processing' ? colors.border : tint }]}>
      <View>
        <Image source={{ uri: item.uri }} style={styles.image} contentFit="cover" transition={200} />
        <Pressable
          onPress={onRemove}
          accessibilityRole="button"
          accessibilityLabel="Remove photo"
          hitSlop={8}
          style={styles.remove}
        >
          <Ionicons name="close" size={18} color={colors.white} />
        </Pressable>
        {state === 'processing' && (
          <View style={styles.overlay}>
            <ActivityIndicator size="large" color={colors.white} />
          </View>
        )}
      </View>

      <View style={{ padding: spacing.lg, gap: spacing.md }}>
        {state === 'processing' && (
          <>
            <Text style={styles.heading}>Analyzing Image...</Text>
            <ProgressBar progress={item.progress} />
            <Text style={styles.muted}>
              {item.stage ?? 'Working'} · {Math.round(item.progress * 100)}%
            </Text>
          </>
        )}

        {state === 'accepted' && item.result && (
          <>
            <Status icon="checkmark-circle" color={colors.success} title="Car Detected!" />
            <Text style={styles.muted}>
              Confidence {getDetectionConfidence(item.result)}%
              {item.result.carCount > 1 ? ` · ${item.result.carCount} cars found` : ''}
            </Text>
            <ProgressBar progress={item.result.confidence} color={colors.success} />
            {item.saved ? (
              <View style={styles.savedRow}>
                <Ionicons name="checkmark" size={16} color={colors.success} />
                <Text style={{ color: colors.success, fontWeight: '600' }}>Saved to gallery</Text>
              </View>
            ) : (
              <Button title="Save to Gallery" icon="download-outline" onPress={onSave} small />
            )}
          </>
        )}

        {state === 'rejected' && (
          <>
            <Status icon="close-circle" color={colors.danger} title="No Car Detected!" />
            <Text style={styles.muted}>{item.message}</Text>
            <View style={styles.row}>
              <Button title="Select Another" icon="images-outline" onPress={onPickAnother} variant="secondary" small style={{ flex: 1 }} />
              <Button title="Re-check" icon="refresh" onPress={onRetry} variant="ghost" small />
            </View>
          </>
        )}

        {state === 'error' && (
          <>
            <Status icon="warning" color={colors.danger} title="Analysis Failed" />
            <Text style={styles.muted}>{item.message}</Text>
            <Button title="Retry" icon="refresh" onPress={onRetry} small />
          </>
        )}

        {state === 'duplicate' && (
          <>
            <Status icon="copy" color={colors.warning} title="Duplicate Photo" />
            <Text style={styles.muted}>{item.message}</Text>
          </>
        )}
      </View>
    </Animated.View>
  );
}

function Status({ icon, color, title }: { icon: React.ComponentProps<typeof Ionicons>['name']; color: string; title: string }) {
  return (
    <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.row}>
      <Ionicons name={icon} size={30} color={color} />
      <Text style={[styles.heading, { color }]}>{title}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.xl,
    borderWidth: 1.5,
    overflow: 'hidden',
    marginBottom: spacing.lg,
  },
  image: { width: '100%', aspectRatio: 4 / 3, backgroundColor: colors.bgDeep },
  overlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(6,11,28,0.55)', alignItems: 'center', justifyContent: 'center' },
  remove: {
    position: 'absolute', top: 12, right: 12, width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(6,11,28,0.7)', alignItems: 'center', justifyContent: 'center',
  },
  heading: { color: colors.white, fontSize: 20, fontWeight: '800' },
  muted: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  savedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8 },
});
