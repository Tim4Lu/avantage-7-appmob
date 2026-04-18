import { getDefaultConfig } from "expo/metro-config";
import { withNativeWind } from "nativewind/metro-config";

// Використовуємо process.cwd(), щоб Windows точно знав, де ми
const config = getDefaultConfig(process.cwd());

export default withNativeWind(config, { input: "./global.css" });