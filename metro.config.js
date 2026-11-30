const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Allow the bundled ONNX model to be treated as a static asset.
config.resolver.assetExts.push('onnx');

module.exports = config;
