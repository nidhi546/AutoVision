import type { Settings } from '@/types';

export const APP_NAME = 'AutoVision';
export const APP_TAGLINE = 'AI car photo verification';

export const DEFAULT_SETTINGS: Settings = {
  threshold: 0.6,
  acceptTrucks: false,
};

export const THRESHOLD_MIN = 0.3;
export const THRESHOLD_MAX = 0.95;

/** Longest edge (px) used for model input; also bounds memory for huge photos. */
export const MODEL_INPUT_SIZE = 640;

/** Max photos selectable in one go. */
export const MAX_SELECTION = 10;

export const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif'];

/** COCO class ids used by YOLOv8 (80-class model). */
export const COCO_CAR = 2;
export const COCO_TRUCK = 7;
