export type DetectionStatus = 'accepted' | 'rejected' | 'error';

/** Bounding box, normalised to 0..1 relative to the original image. */
export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DetectedObject {
  classId: number;
  label: string;
  confidence: number; // 0..1
  box: BoundingBox;
}

export interface DetectionResult {
  isCarDetected: boolean;
  /** Highest confidence among accepted vehicle classes (0..1). 0 when none. */
  confidence: number;
  detectedObjects: DetectedObject[];
  status: DetectionStatus;
  /** Human readable explanation for rejections / failures. */
  errorMessage?: string;
  /** Number of vehicles that passed the threshold. */
  carCount: number;
  /** Provider id that produced the result. */
  provider: string;
  durationMs: number;
}

export type ItemState = 'processing' | 'accepted' | 'rejected' | 'error' | 'duplicate';

export interface ValidationItem {
  id: string;
  uri: string;
  fileName?: string;
  state: ItemState;
  progress: number; // 0..1
  stage?: string;
  result?: DetectionResult;
  saved: boolean;
  hash?: string;
  message?: string;
}

export interface SavedPhoto {
  id: string;
  uri: string;
  confidence: number;
  carCount: number;
  hash: string;
  createdAt: number;
}

export interface Settings {
  /** 0..1 minimum confidence for a car to count. */
  threshold: number;
  /** Treat trucks as acceptable vehicles. */
  acceptTrucks: boolean;
}

export interface Stats {
  accepted: number;
  rejected: number;
}
