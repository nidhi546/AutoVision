/**
 * Runs the real model + the app's pre/post-processing in Node against sample
 * images:  npm run test:detection -- path/to/car.jpg [more.jpg ...]
 */
import fs from 'node:fs';
import path from 'node:path';
import * as ort from 'onnxruntime-web';
import jpeg from 'jpeg-js';
import { preprocess, postprocess } from '../src/services/detection/yolo';
import { decideResult } from '../src/services/detection/decision';

async function main() {
  const files = process.argv.slice(2);
  if (!files.length) throw new Error('Pass at least one jpeg path');
  const session = await ort.InferenceSession.create(fs.readFileSync(path.resolve(__dirname, '../assets/models/yolov8n.onnx')));
  console.log('inputs', session.inputNames, 'outputs', session.outputNames);
  for (const f of files) {
    const img = jpeg.decode(fs.readFileSync(f), { useTArray: true, formatAsRGBA: true });
    const { tensor, info } = preprocess(img, 640);
    const out = await session.run({ [session.inputNames[0]]: new ort.Tensor('float32', tensor, [1, 3, 640, 640]) });
    const o = out[session.outputNames[0]];
    const objs = postprocess(o.data as Float32Array, info, { minScore: 0.25, iouThreshold: 0.45, dims: o.dims });
    const res = decideResult(objs, { threshold: 0.6, acceptTrucks: false }, 'onnx-yolov8n', 0);
    console.log(`\n${path.basename(f)} dims=${o.dims} -> ${res.status} conf=${res.confidence.toFixed(2)} cars=${res.carCount}`);
    console.log(' ', res.errorMessage ?? '', objs.slice(0, 6).map((d) => `${d.label}:${d.confidence.toFixed(2)}`).join(', '));
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
