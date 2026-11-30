/**
 * Public car-detection API used by the UI.
 *
 *   detectCar(uri)            -> raw result using the current settings
 *   validateCarImage(uri)     -> same, but never throws (errors become status "error")
 *   getDetectionConfidence(r) -> confidence as a 0-100 integer
 *
 * The AI backend is a pluggable `DetectionProvider`; swap it with `setProvider`.
 */
import { DEFAULT_SETTINGS } from '@/constants/config';
import type { DetectionResult, Settings } from '@/types';
import { decideResult } from './detection/decision';
import { onnxYoloProvider } from './detection/onnxProvider';
import { DetectionError, type DetectionProvider, type DetectOptions } from './detection/provider';

let provider: DetectionProvider = onnxYoloProvider;
let currentSettings: Settings = DEFAULT_SETTINGS;

export function setProvider(p: DetectionProvider) {
  provider = p;
}
export function getProvider(): DetectionProvider {
  return provider;
}
export function configureDetection(settings: Settings) {
  currentSettings = settings;
}
export function warmUpDetection() {
  return provider.warmUp?.().catch(() => {});
}

export interface DetectionOutput extends DetectionResult {
  hash?: string;
}

/** Runs inference and applies the accept/reject rules. Throws DetectionError on failure. */
export async function detectCar(
  imageUri: string,
  options?: DetectOptions & { settings?: Settings }
): Promise<DetectionOutput> {
  const settings = options?.settings ?? currentSettings;
  const started = Date.now();
  const { objects, hash } = await provider.detect(imageUri, options);
  options?.onProgress?.(1, 'Done');
  return { ...decideResult(objects, settings, provider.id, Date.now() - started), hash };
}

/** Never throws. A service failure yields status "error" and is never treated as accepted. */
export async function validateCarImage(
  imageUri: string,
  options?: DetectOptions & { settings?: Settings }
): Promise<DetectionOutput> {
  const started = Date.now();
  try {
    return await detectCar(imageUri, options);
  } catch (e) {
    const err = e instanceof DetectionError ? e : new DetectionError(String((e as Error)?.message ?? e), 'unknown');
    return {
      isCarDetected: false,
      confidence: 0,
      detectedObjects: [],
      status: 'error',
      errorMessage:
        err.code === 'invalid-image'
          ? err.message
          : `${err.message} You can retry — the photo was not accepted.`,
      carCount: 0,
      provider: provider.id,
      durationMs: Date.now() - started,
    };
  }
}

export function getDetectionConfidence(result: Pick<DetectionResult, 'confidence'>): number {
  return Math.round(result.confidence * 100);
}
