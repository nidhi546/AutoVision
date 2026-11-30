import type { ImagePickerAsset } from 'expo-image-picker';
import { ALLOWED_EXTENSIONS } from '@/constants/config';

export function isSupportedImage(asset: ImagePickerAsset): boolean {
  if (asset.mimeType && !asset.mimeType.startsWith('image/')) return false;
  const name = asset.fileName ?? asset.uri.split('?')[0];
  const ext = name.split('.').pop()?.toLowerCase();
  // Camera captures and some pickers give extension-less URIs; trust mimeType/type in that case.
  if (!ext || ext.length > 5 || ext === name.toLowerCase()) return asset.type !== 'video';
  return ALLOWED_EXTENSIONS.includes(ext);
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function pct(v: number): string {
  return `${Math.round(v * 100)}%`;
}
