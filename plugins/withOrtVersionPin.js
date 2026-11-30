/**
 * Pins the native ONNX Runtime binaries to the same version as the JS package.
 * `onnxruntime-react-native` otherwise pulls `onnxruntime-c` (iOS) at "latest",
 * which can drift from the JS/C++ bindings (1.24.3).
 */
const { withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

const ORT_VERSION = require('onnxruntime-react-native/package.json').version;

module.exports = function withOrtVersionPin(config) {
  return withDangerousMod(config, [
    'ios',
    (cfg) => {
      const podfile = path.join(cfg.modRequest.platformProjectRoot, 'Podfile');
      let contents = fs.readFileSync(podfile, 'utf8');
      const line = `  pod 'onnxruntime-c', '${ORT_VERSION}'`;
      if (!contents.includes("pod 'onnxruntime-c'")) {
        contents = contents.replace(/^(target .+ do)$/m, `$1\n  # pinned by plugins/withOrtVersionPin.js\n${line}`);
        fs.writeFileSync(podfile, contents);
      }
      return cfg;
    },
  ]);
};
