import { Asset } from 'expo-asset';
import * as Crypto from 'expo-crypto';
import { File } from 'expo-file-system';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { InferenceSession, Tensor } from 'onnxruntime-react-native';
import jpeg from 'jpeg-js';

import { MODEL_INPUT_SIZE } from '@/constants/config';
import { DetectionError, type DetectionProvider, type DetectOptions } from './provider';
import { postprocess, preprocess } from './yolo';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const MODEL = require('../../../assets/models/yolov8n.onnx');

let sessionPromise: Promise<InferenceSession> | null = null;

function loadSession(): Promise<InferenceSession> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const [asset] = await Asset.loadAsync(MODEL);
      if (!asset?.localUri) throw new DetectionError('The AI model file could not be loaded.', 'model');
      // onnxruntime expects a plain filesystem path, not a file:// URI.
      const path = decodeURI(asset.localUri.replace(/^file:\/\//, ''));
      return InferenceSession.create(path, { executionProviders: ['cpu'], graphOptimizationLevel: 'all' });
    })().catch((e) => {
      sessionPromise = null; // allow retry
      throw e instanceof DetectionError ? e : new DetectionError(`AI model failed to start: ${String(e?.message ?? e)}`, 'model');
    });
  }
  return sessionPromise;
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

export const onnxYoloProvider: DetectionProvider = {
  id: 'onnx-yolov8n',
  name: 'YOLOv8n (on-device)',
  onDevice: true,

  async warmUp() {
    await loadSession();
  },

  async detect(imageUri: string, options?: DetectOptions) {
    const progress = options?.onProgress ?? (() => {});

    progress(0.05, 'Preparing image');
    let bytes: Uint8Array;
    try {
      // Downscale first: bounds memory/CPU for huge photos, converts PNG/WEBP/HEIC to JPEG.
      const resized = await manipulateAsync(
        imageUri,
        [{ resize: { width: MODEL_INPUT_SIZE } }],
        { compress: 0.92, format: SaveFormat.JPEG }
      );
      bytes = await new File(resized.uri).bytes();
    } catch {
      throw new DetectionError('This file could not be read as an image.', 'invalid-image');
    }
    const hash = toHex(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, bytes as unknown as ArrayBuffer));

    progress(0.3, 'Decoding pixels');
    let img;
    try {
      img = jpeg.decode(bytes, { useTArray: true, formatAsRGBA: true, maxMemoryUsageInMB: 256 });
    } catch {
      throw new DetectionError('This image is corrupted or in an unsupported format.', 'invalid-image');
    }

    const { tensor, info } = preprocess(img, MODEL_INPUT_SIZE);

    progress(0.5, 'Loading AI model');
    const session = await loadSession();

    progress(0.7, 'Analyzing image');
    try {
      const input = new Tensor('float32', tensor, [1, 3, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE]);
      const out = await session.run({ [session.inputNames[0]]: input });
      const o = out[session.outputNames[0]];
      progress(0.92, 'Reading results');
      const objects = postprocess(o.data as Float32Array, info, {
        minScore: 0.25,
        iouThreshold: 0.45,
        dims: o.dims,
      });
      return { objects, hash };
    } catch (e: any) {
      throw new DetectionError(`AI inference failed: ${String(e?.message ?? e)}`, 'model');
    }
  },
};
