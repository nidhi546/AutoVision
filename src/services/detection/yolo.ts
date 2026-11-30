/**
 * Pure (platform independent) YOLOv8 helpers: letterbox pre-processing,
 * output decoding and non-max suppression. No React Native imports so the
 * exact same code can be exercised from Node (see scripts/test-detection.ts).
 */
import { COCO_LABELS } from '@/constants/coco';
import type { DetectedObject } from '@/types';

export interface RgbaImage {
  width: number;
  height: number;
  data: Uint8Array | Uint8ClampedArray; // RGBA
}

export interface LetterboxInfo {
  scale: number;
  padX: number;
  padY: number;
  srcWidth: number;
  srcHeight: number;
}

/** Resizes (nearest/bilinear) + pads the image to size x size and returns CHW float32 RGB in 0..1. */
export function preprocess(img: RgbaImage, size: number): { tensor: Float32Array; info: LetterboxInfo } {
  const scale = Math.min(size / img.width, size / img.height);
  const newW = Math.max(1, Math.round(img.width * scale));
  const newH = Math.max(1, Math.round(img.height * scale));
  const padX = Math.floor((size - newW) / 2);
  const padY = Math.floor((size - newH) / 2);
  const plane = size * size;
  const tensor = new Float32Array(3 * plane).fill(114 / 255);

  const { data, width: sw, height: sh } = img;
  const xRatio = sw / newW;
  const yRatio = sh / newH;

  for (let y = 0; y < newH; y++) {
    const fy = Math.min(sh - 1, Math.max(0, (y + 0.5) * yRatio - 0.5));
    const y0 = Math.floor(fy);
    const y1 = Math.min(sh - 1, y0 + 1);
    const wy = fy - y0;
    const rowOut = (y + padY) * size + padX;
    for (let x = 0; x < newW; x++) {
      const fx = Math.min(sw - 1, Math.max(0, (x + 0.5) * xRatio - 0.5));
      const x0 = Math.floor(fx);
      const x1 = Math.min(sw - 1, x0 + 1);
      const wx = fx - x0;
      const i00 = (y0 * sw + x0) * 4;
      const i01 = (y0 * sw + x1) * 4;
      const i10 = (y1 * sw + x0) * 4;
      const i11 = (y1 * sw + x1) * 4;
      const o = rowOut + x;
      for (let c = 0; c < 3; c++) {
        const top = data[i00 + c] * (1 - wx) + data[i01 + c] * wx;
        const bottom = data[i10 + c] * (1 - wx) + data[i11 + c] * wx;
        tensor[c * plane + o] = (top * (1 - wy) + bottom * wy) / 255;
      }
    }
  }
  return { tensor, info: { scale, padX, padY, srcWidth: img.width, srcHeight: img.height } };
}

interface Candidate extends DetectedObject {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function iou(a: Candidate, b: Candidate): number {
  const ix = Math.max(0, Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1));
  const iy = Math.max(0, Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1));
  const inter = ix * iy;
  const union = (a.x2 - a.x1) * (a.y2 - a.y1) + (b.x2 - b.x1) * (b.y2 - b.y1) - inter;
  return union <= 0 ? 0 : inter / union;
}

export interface PostprocessOptions {
  /** Candidates below this score are dropped (display floor, not the accept threshold). */
  minScore: number;
  iouThreshold: number;
  /** Which output layout: [84, N] ("channels-first", default for YOLOv8) or [N, 84]. Auto-detected from dims. */
  dims: readonly number[];
}

/**
 * Decodes a YOLOv8 detection head: 4 box values (cx, cy, w, h in input pixels)
 * + one score per class (already sigmoid-activated, there is no objectness).
 */
export function postprocess(
  output: Float32Array,
  info: LetterboxInfo,
  opts: PostprocessOptions
): DetectedObject[] {
  const [, a, b] = opts.dims.length === 3 ? opts.dims : [1, opts.dims[0], opts.dims[1]];
  const channelsFirst = a < b; // [1, 84, 8400]
  const numChannels = channelsFirst ? a : b;
  const numBoxes = channelsFirst ? b : a;
  const numClasses = numChannels - 4;
  if (numClasses <= 0) throw new Error(`Unexpected model output shape [${opts.dims.join(', ')}]`);

  const at = (box: number, ch: number) =>
    channelsFirst ? output[ch * numBoxes + box] : output[box * numChannels + ch];

  const candidates: Candidate[] = [];
  for (let i = 0; i < numBoxes; i++) {
    let best = -1;
    let bestScore = 0;
    for (let c = 0; c < numClasses; c++) {
      const s = at(i, 4 + c);
      if (s > bestScore) {
        bestScore = s;
        best = c;
      }
    }
    if (best < 0 || bestScore < opts.minScore) continue;

    const cx = at(i, 0);
    const cy = at(i, 1);
    const w = at(i, 2);
    const h = at(i, 3);
    // undo letterbox, clamp to the source image, normalise to 0..1
    const x1 = Math.max(0, Math.min(info.srcWidth, (cx - w / 2 - info.padX) / info.scale));
    const y1 = Math.max(0, Math.min(info.srcHeight, (cy - h / 2 - info.padY) / info.scale));
    const x2 = Math.max(0, Math.min(info.srcWidth, (cx + w / 2 - info.padX) / info.scale));
    const y2 = Math.max(0, Math.min(info.srcHeight, (cy + h / 2 - info.padY) / info.scale));
    if (x2 <= x1 || y2 <= y1) continue;

    candidates.push({
      classId: best,
      label: COCO_LABELS[best] ?? `class_${best}`,
      confidence: bestScore,
      box: {
        x: x1 / info.srcWidth,
        y: y1 / info.srcHeight,
        width: (x2 - x1) / info.srcWidth,
        height: (y2 - y1) / info.srcHeight,
      },
      x1,
      y1,
      x2,
      y2,
    });
  }

  // class-aware NMS
  candidates.sort((p, q) => q.confidence - p.confidence);
  const kept: Candidate[] = [];
  for (const cand of candidates) {
    let suppressed = false;
    for (const k of kept) {
      if (k.classId === cand.classId && iou(k, cand) > opts.iouThreshold) {
        suppressed = true;
        break;
      }
    }
    if (!suppressed) kept.push(cand);
    if (kept.length >= 100) break;
  }
  return kept.map(({ x1: _x1, y1: _y1, x2: _x2, y2: _y2, ...obj }) => obj);
}
