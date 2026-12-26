// Learn more https://docs.expo.io/guides/customizing-metro
const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname)

// CoachUniverse Builder ek hi machine pe ek ke baad ek kai orgs build karta
// hai. Tailwind colors brand.json se aate hain; purana Metro/NativeWind cache
// pichhli org ke colors bundle me daal sakta hai — builder pe cache band.
if (process.env.WHITELABEL_BUILD === '1') {
  config.resetCache = true;
}

module.exports = withNativeWind(config, { input: './global.css' })
