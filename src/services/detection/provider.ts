import type { DetectedObject } from '@/types';

export interface DetectOptions {
  onProgress?: (progress: number, stage: string) => void;
}

export interface PreparedImage {
  /** Content hash of the (resized) image, used for duplicate prevention. */
  hash: string;
}

/**
 * Contract every detection backend implements. Swap the provider in
 * `carDetection.ts` (e.g. for a server-side model) without touching the UI.
 */
export interface DetectionProvider {
  readonly id: string;
  readonly name: string;
  /** True when the image never leaves the device. */
  readonly onDevice: boolean;
  detect(imageUri: string, options?: DetectOptions): Promise<{ objects: DetectedObject[]; hash: string }>;
  /** Optional: warm up (load model) ahead of the first request. */
  warmUp?(): Promise<void>;
}

export class DetectionError extends Error {
  constructor(message: string, public readonly code: 'invalid-image' | 'model' | 'network' | 'unknown') {
    super(message);
    this.name = 'DetectionError';
  }
}
