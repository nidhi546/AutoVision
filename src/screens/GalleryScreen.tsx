import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useState } from 'react';
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, EmptyState, ScreenTitle } from '@/components/ui';
import { colors, radius, spacing } from '@/constants/theme';
import { useApp } from '@/context/AppContext';
import type { SavedPhoto } from '@/types';
import { pct } from '@/utils/images';

const COLS = 3;
const GAP = 8;

export function GalleryScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { gallery, deleteSaved } = useApp();
  const [selected, setSelected] = useState<SavedPhoto | null>(null);
  const size = (width - spacing.lg * 2 - GAP * (COLS - 1)) / COLS;

  const confirmDelete = (p: SavedPhoto) =>
    Alert.alert('Delete photo?', 'This removes it from your gallery.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setSelected(null);
          await deleteSaved(p.id);
        },
      },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, paddingTop: insets.top + spacing.lg }}>
      <View style={{ paddingHorizontal: spacing.lg }}>
        <ScreenTitle title="Gallery" subtitle={`${gallery.length} verified car photo${gallery.length === 1 ? '' : 's'}`} />
      </View>
      <FlatList
        data={gallery}
        keyExtractor={(p) => p.id}
        numColumns={COLS}
        columnWrapperStyle={{ gap: GAP }}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: GAP, paddingBottom: 40, flexGrow: 1 }}
        ListEmptyComponent={
          <EmptyState icon="car-sport-outline" title="No saved cars yet" text="Accepted photos you save will appear here." />
        }
        renderItem={({ item }) => (
          <Pressable onPress={() => setSelected(item)} accessibilityRole="imagebutton" accessibilityLabel="Open photo">
            <Image source={{ uri: item.uri }} style={{ width: size, height: size, borderRadius: radius.md }} contentFit="cover" />
            <View style={styles.badge}>
              <Ionicons name="checkmark-circle" size={12} color={colors.success} />
              <Text style={styles.badgeText}>{pct(item.confidence)}</Text>
            </View>
          </Pressable>
        )}
      />

      <Modal visible={!!selected} animationType="fade" transparent onRequestClose={() => setSelected(null)}>
        <View style={styles.modal}>
          {selected && (
            <>
              <Image source={{ uri: selected.uri }} style={{ width: '100%', height: '65%' }} contentFit="contain" />
              <Text style={styles.meta}>
                Car detected · {pct(selected.confidence)} confidence · {new Date(selected.createdAt).toLocaleDateString()}
              </Text>
              <View style={{ flexDirection: 'row', gap: spacing.md, padding: spacing.lg, paddingBottom: insets.bottom + spacing.lg }}>
                <Button title="Close" variant="secondary" onPress={() => setSelected(null)} style={{ flex: 1 }} />
                <Button title="Delete" icon="trash" variant="danger" onPress={() => confirmDelete(selected)} style={{ flex: 1 }} />
              </View>
            </>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute', left: 6, bottom: 6, flexDirection: 'row', gap: 3, alignItems: 'center',
    backgroundColor: 'rgba(6,11,28,0.8)', paddingHorizontal: 6, paddingVertical: 3, borderRadius: 10,
  },
  badgeText: { color: colors.white, fontSize: 11, fontWeight: '700' },
  modal: { flex: 1, backgroundColor: 'rgba(6,11,28,0.97)', justifyContent: 'center' },
  meta: { color: colors.textMuted, textAlign: 'center', marginTop: spacing.lg },
});
