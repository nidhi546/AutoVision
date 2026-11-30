import * as Haptics from 'expo-haptics';
import type { ImagePickerAsset } from 'expo-image-picker';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { DEFAULT_SETTINGS } from '@/constants/config';
import { configureDetection, validateCarImage, warmUpDetection } from '@/services/carDetection';
import {
  copyIntoGallery,
  deleteGalleryFile,
  loadGallery,
  loadSettings,
  loadStats,
  persistGallery,
  saveSettings,
  saveStats,
} from '@/storage';
import type { SavedPhoto, Settings, Stats, ValidationItem } from '@/types';
import { isSupportedImage, newId } from '@/utils/images';

interface AppState {
  ready: boolean;
  settings: Settings;
  updateSettings: (patch: Partial<Settings>) => void;
  stats: Stats;
  resetStats: () => void;
  gallery: SavedPhoto[];
  deleteSaved: (id: string) => Promise<void>;
  items: ValidationItem[];
  addImages: (assets: ImagePickerAsset[]) => { added: number; skipped: number };
  retry: (id: string) => void;
  removeItem: (id: string) => void;
  clearSession: () => void;
  saveItem: (id: string) => Promise<void>;
  saveAllAccepted: () => Promise<number>;
}

const Ctx = createContext<AppState | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [stats, setStats] = useState<Stats>({ accepted: 0, rejected: 0 });
  const [gallery, setGallery] = useState<SavedPhoto[]>([]);
  const [items, setItems] = useState<ValidationItem[]>([]);

  const itemsRef = useRef<ValidationItem[]>([]);
  const settingsRef = useRef(settings);
  const galleryRef = useRef<SavedPhoto[]>([]);
  const queue = useRef<string[]>([]);
  const running = useRef(false);
  const counted = useRef(new Set<string>());

  const commitItems = useCallback((next: ValidationItem[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);
  const patchItem = useCallback(
    (id: string, patch: Partial<ValidationItem>) => {
      commitItems(itemsRef.current.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    },
    [commitItems]
  );

  // ---- boot -------------------------------------------------------------
  useEffect(() => {
    (async () => {
      const [s, st, g] = await Promise.all([loadSettings(), loadStats(), loadGallery()]);
      settingsRef.current = s;
      configureDetection(s);
      galleryRef.current = g;
      setSettings(s);
      setStats(st);
      setGallery(g);
      setReady(true);
      warmUpDetection(); // load the model in the background
    })();
  }, []);

  // ---- settings / stats ---------------------------------------------------
  const updateSettings = useCallback((patch: Partial<Settings>) => {
    const next = { ...settingsRef.current, ...patch };
    settingsRef.current = next;
    configureDetection(next);
    setSettings(next);
    saveSettings(next).catch(() => {});
  }, []);

  const bumpStats = useCallback((key: keyof Stats) => {
    setStats((prev) => {
      const next = { ...prev, [key]: prev[key] + 1 };
      saveStats(next).catch(() => {});
      return next;
    });
  }, []);

  const resetStats = useCallback(() => {
    const zero = { accepted: 0, rejected: 0 };
    setStats(zero);
    saveStats(zero).catch(() => {});
  }, []);

  // ---- validation queue (one inference at a time) -------------------------
  const pump = useCallback(async () => {
    if (running.current) return;
    running.current = true;
    try {
      while (queue.current.length) {
        const id = queue.current.shift()!;
        const item = itemsRef.current.find((i) => i.id === id);
        if (!item) continue; // removed meanwhile

        patchItem(id, { state: 'processing', progress: 0.02, stage: 'Starting', message: undefined });
        const result = await validateCarImage(item.uri, {
          settings: settingsRef.current,
          onProgress: (progress, stage) => {
            if (itemsRef.current.some((i) => i.id === id)) patchItem(id, { progress, stage });
          },
        });
        if (!itemsRef.current.some((i) => i.id === id)) continue;

        // duplicate prevention: same content already saved or already in this session
        if (result.hash && result.status !== 'error') {
          const dupe =
            galleryRef.current.some((p) => p.hash === result.hash) ||
            itemsRef.current.some((i) => i.id !== id && i.hash === result.hash && i.state !== 'duplicate');
          if (dupe) {
            patchItem(id, {
              state: 'duplicate',
              progress: 1,
              result,
              hash: result.hash,
              message: 'This photo was already added.',
            });
            continue;
          }
        }

        patchItem(id, {
          state: result.status,
          progress: 1,
          stage: undefined,
          result,
          hash: result.hash,
          message: result.errorMessage,
        });
        if (result.status !== 'error' && !counted.current.has(id)) {
          counted.current.add(id);
          bumpStats(result.status === 'accepted' ? 'accepted' : 'rejected');
        }
        Haptics.notificationAsync(
          result.status === 'accepted'
            ? Haptics.NotificationFeedbackType.Success
            : Haptics.NotificationFeedbackType.Error
        ).catch(() => {});
      }
    } finally {
      running.current = false;
    }
  }, [bumpStats, patchItem]);

  const addImages = useCallback(
    (assets: ImagePickerAsset[]) => {
      let skipped = 0;
      const fresh: ValidationItem[] = [];
      for (const a of assets) {
        const sameUri = itemsRef.current.some((i) => i.uri === a.uri) || fresh.some((i) => i.uri === a.uri);
        if (sameUri || !isSupportedImage(a)) {
          skipped++;
          continue;
        }
        fresh.push({
          id: newId(),
          uri: a.uri,
          fileName: a.fileName ?? undefined,
          state: 'processing',
          progress: 0,
          stage: 'Queued',
          saved: false,
        });
      }
      if (fresh.length) {
        commitItems([...fresh, ...itemsRef.current]);
        queue.current.push(...fresh.map((f) => f.id));
        pump();
      }
      return { added: fresh.length, skipped };
    },
    [commitItems, pump]
  );

  const retry = useCallback(
    (id: string) => {
      patchItem(id, { state: 'processing', progress: 0, stage: 'Queued', message: undefined, result: undefined });
      queue.current.push(id);
      pump();
    },
    [patchItem, pump]
  );

  const removeItem = useCallback(
    (id: string) => {
      queue.current = queue.current.filter((q) => q !== id);
      commitItems(itemsRef.current.filter((i) => i.id !== id));
    },
    [commitItems]
  );

  const clearSession = useCallback(() => {
    queue.current = [];
    commitItems([]);
  }, [commitItems]);

  // ---- gallery ----------------------------------------------------------
  const saveItem = useCallback(
    async (id: string) => {
      const item = itemsRef.current.find((i) => i.id === id);
      // Only accepted images may ever be stored.
      if (!item || item.state !== 'accepted' || !item.result || item.saved || !item.hash) return;
      if (galleryRef.current.some((p) => p.hash === item.hash)) {
        patchItem(id, { saved: true });
        return;
      }
      const photoId = newId();
      const uri = await copyIntoGallery(item.uri, photoId);
      const photo: SavedPhoto = {
        id: photoId,
        uri,
        hash: item.hash,
        confidence: item.result.confidence,
        carCount: item.result.carCount,
        createdAt: Date.now(),
      };
      const next = [photo, ...galleryRef.current];
      galleryRef.current = next;
      setGallery(next);
      await persistGallery(next);
      patchItem(id, { saved: true });
    },
    [patchItem]
  );

  const saveAllAccepted = useCallback(async () => {
    const todo = itemsRef.current.filter((i) => i.state === 'accepted' && !i.saved);
    for (const i of todo) await saveItem(i.id);
    return todo.length;
  }, [saveItem]);

  const deleteSaved = useCallback(async (id: string) => {
    const next = galleryRef.current.filter((p) => p.id !== id);
    galleryRef.current = next;
    setGallery(next);
    deleteGalleryFile(id);
    await persistGallery(next);
  }, []);

  const value = useMemo<AppState>(
    () => ({
      ready, settings, updateSettings, stats, resetStats, gallery, deleteSaved,
      items, addImages, retry, removeItem, clearSession, saveItem, saveAllAccepted,
    }),
    [ready, settings, updateSettings, stats, resetStats, gallery, deleteSaved, items, addImages, retry, removeItem, clearSession, saveItem, saveAllAccepted]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp must be used inside <AppProvider>');
  return v;
}
