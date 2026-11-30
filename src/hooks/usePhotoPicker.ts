import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useCallback } from 'react';
import { Alert, Linking, Platform } from 'react-native';

import { MAX_SELECTION } from '@/constants/config';
import { useApp } from '@/context/AppContext';

function explainPermission(what: 'camera' | 'photo library') {
  Alert.alert(
    `${what === 'camera' ? 'Camera' : 'Photo library'} access needed`,
    `Enable ${what} access for AutoVision in Settings to continue.`,
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Open Settings', onPress: () => Linking.openSettings() },
    ]
  );
}

/** Gallery + camera entry points that feed the validation queue. */
export function usePhotoPicker() {
  const { addImages } = useApp();

  const handle = useCallback(
    (assets: ImagePicker.ImagePickerAsset[]) => {
      const { added, skipped } = addImages(assets);
      if (skipped && !added) {
        Alert.alert('Unsupported or duplicate', 'Those files were skipped. Use JPG, PNG or WEBP photos.');
        return;
      }
      if (skipped) Alert.alert('Some files skipped', `${skipped} unsupported or duplicate file(s) were ignored.`);
      if (added) router.push('/validate');
    },
    [addImages]
  );

  const pickFromLibrary = useCallback(async () => {
    try {
      // On Android the system photo picker needs no permission; iOS PHPicker likewise.
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: MAX_SELECTION,
        quality: 1,
        exif: false,
      });
      if (!res.canceled) handle(res.assets);
    } catch {
      explainPermission('photo library');
    }
  }, [handle]);

  const takePhoto = useCallback(async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      if (!perm.canAskAgain || Platform.OS === 'ios') explainPermission('camera');
      return;
    }
    try {
      const res = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.9, exif: false });
      if (!res.canceled) handle(res.assets);
    } catch {
      Alert.alert('Camera unavailable', 'The camera could not be opened on this device.');
    }
  }, [handle]);

  return { pickFromLibrary, takePhoto };
}
