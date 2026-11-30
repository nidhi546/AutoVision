/**
 * onnxruntime-react-native ships a legacy `unimodule.json`, which makes Expo's
 * autolinking think it conflicts with an Expo module and skip it. Declaring the
 * platforms explicitly here forces it to be linked on both platforms.
 */
module.exports = {
  dependencies: {
    'onnxruntime-react-native': {
      platforms: { android: {}, ios: {} },
    },
  },
};
