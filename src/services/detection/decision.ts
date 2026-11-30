import { COCO_CAR, COCO_TRUCK } from '@/constants/config';
import type { DetectedObject, DetectionResult, Settings } from '@/types';

export function acceptedClassIds(settings: Pick<Settings, 'acceptTrucks'>): number[] {
  return settings.acceptTrucks ? [COCO_CAR, COCO_TRUCK] : [COCO_CAR];
}

/** Turns raw detections into an accept / reject decision with a user-facing reason. */
export function decideResult(
  objects: DetectedObject[],
  settings: Settings,
  provider: string,
  durationMs: number
): DetectionResult {
  const ids = acceptedClassIds(settings);
  const vehicles = objects.filter((o) => ids.includes(o.classId));
  const passing = vehicles.filter((o) => o.confidence >= settings.threshold);
  const top = vehicles.reduce((m, o) => Math.max(m, o.confidence), 0);

  if (passing.length > 0) {
    const best = passing.reduce((m, o) => Math.max(m, o.confidence), 0);
    return {
      isCarDetected: true,
      confidence: best,
      detectedObjects: objects,
      status: 'accepted',
      carCount: passing.length,
      provider,
      durationMs,
    };
  }

  let reason: string;
  if (top > 0) {
    reason = `A possible car was found, but only ${Math.round(top * 100)}% sure — below your ${Math.round(
      settings.threshold * 100
    )}% threshold. Try a clearer photo with the whole car in view.`;
  } else {
    const others = [...new Set(objects.filter((o) => o.confidence >= 0.4).map((o) => o.label))].slice(0, 3);
    reason = others.length
      ? `This looks like ${others.join(', ')} — not a car.`
      : 'No car could be found in this photo.';
    const truck = objects.find((o) => o.classId === COCO_TRUCK && o.confidence >= 0.4);
    if (truck && !settings.acceptTrucks) {
      reason += ' Trucks are not accepted (you can enable them in Settings).';
    }
  }

  return {
    isCarDetected: false,
    confidence: top,
    detectedObjects: objects,
    status: 'rejected',
    errorMessage: reason,
    carCount: 0,
    provider,
    durationMs,
  };
}
