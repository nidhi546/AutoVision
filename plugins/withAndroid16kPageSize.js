/**
 * Android 15+ devices may use 16 KB memory pages. `onnxruntime-react-native`
 * compiles libonnxruntimejsi.so from source with the NDK's default 4 KB ELF
 * alignment, which triggers the "app isn't 16 KB compatible" dialog.
 * NDK r27 supports aligned output via ANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES.
 */
const { withProjectBuildGradle } = require('@expo/config-plugins');

const MARKER = '// pinned by plugins/withAndroid16kPageSize.js';
const SNIPPET = `
${MARKER}
subprojects { subproject ->
  subproject.pluginManager.withPlugin('com.android.library') {
    subproject.android.defaultConfig.externalNativeBuild.cmake.arguments "-DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON"
  }
}
`;

module.exports = function withAndroid16kPageSize(config) {
  return withProjectBuildGradle(config, (cfg) => {
    if (cfg.modResults.language === 'groovy' && !cfg.modResults.contents.includes(MARKER)) {
      cfg.modResults.contents += SNIPPET;
    }
    return cfg;
  });
};
