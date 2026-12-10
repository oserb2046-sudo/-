// הגדרות Metro: ברירת המחדל של Expo, ועוד הפניה אחת (ראו src/polyfills/temporal-global.js)
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const TEMPORAL_SHIM = path.resolve(__dirname, 'src/polyfills/temporal-global.js');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'temporal-polyfill/global') {
    return { type: 'sourceFile', filePath: TEMPORAL_SHIM };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
